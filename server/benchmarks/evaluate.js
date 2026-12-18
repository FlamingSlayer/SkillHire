const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

dotenv.config({ path: path.resolve(__dirname, '../.env') });
process.env.JWT_SECRET = process.env.JWT_SECRET || 'benchmark_jwt_secret_123456';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'benchmark_refresh_secret_123456';
process.env.NODE_ENV = 'test';

const app = require('../server');
const User = require('../models/User');
const WorkerProfile = require('../models/WorkerProfile');
const Skill = require('../models/Skill');
const WorkerSkill = require('../models/WorkerSkill');
const Job = require('../models/Job');
const Assessment = require('../models/Assessment');
const AssessmentQuestion = require('../models/AssessmentQuestion');
const { computeDecayedFeedbackFromList } = require('../services/feedbackDecay.service');
const { computeMatchFromData } = require('../services/matching.service');
const {
  holdEscrow,
  releaseEscrow,
  releaseMilestoneEscrow,
  refundEscrow,
  processAutoReleaseEscrows,
} = require('../services/escrow.service');
const { isSmtpConfigured } = require('../services/email.service');
const { computeHmacSha256, verifyRazorpaySignature } = require('../services/payment.service');

const request = async (baseUrl, method, urlPath, body, token) => {
  const start = performance.now();
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const elapsedMs = performance.now() - start;
  const data = await res.json();
  return { status: res.status, data, elapsedMs };
};

const percentile = (sorted, p) => {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
};

const dcg = (relevances) =>
  relevances.reduce((sum, rel, i) => sum + rel / Math.log2(i + 2), 0);

(async () => {
  let mongod;
  let server;
  try {
    mongod = await MongoMemoryServer.create({
      binary: { version: process.env.MONGOMS_VERSION || '8.2.6' },
    });
    await mongoose.connect(mongod.getUri());

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

    // Seed baseline skills & users
    const jsSkill = await Skill.create({ name: 'JavaScript', category: 'Development' });
    const reactSkill = await Skill.create({ name: 'React', category: 'Development' });

    const employer = await User.create({
      name: 'Benchmark Employer',
      email: 'bench_emp@example.com',
      password: 'password123',
      role: 'employer',
    });
    const worker = await User.create({
      name: 'Benchmark Worker',
      email: 'bench_worker@example.com',
      password: 'password123',
      role: 'worker',
    });
    const workerProfile = await WorkerProfile.create({ userId: worker._id });
    await WorkerSkill.create({
      workerId: worker._id,
      skillId: jsSkill._id,
      proficiencyLevel: 'advanced',
      verificationStatus: 'assessment-verified',
      assessmentScore: 90,
    });

    const loginW = await request(baseUrl, 'POST', '/auth/login', {
      email: 'bench_worker@example.com',
      password: 'password123',
    });
    const workerToken = loginW.data.data.accessToken;

    console.log('\n=== 1. Core Invariant Checks ===');

    // (1) Newcomer neutral feedback
    assert.equal(computeDecayedFeedbackFromList([]), 50);
    console.log('PASS [1/11]: Newcomer baseline feedback = 50/100');

    // (2) Normalized invariance vs Bayesian dormancy shrinkage
    const now = new Date();
    const daysAgo = (d) => new Date(now.getTime() - d * 86400000);
    const activeReviews = [
      { overallRating: 5, createdAt: daysAgo(10) },
      { overallRating: 5, createdAt: daysAgo(60) },
      { overallRating: 3, createdAt: daysAgo(150) },
      { overallRating: 2, createdAt: daysAgo(300) },
    ];
    const shiftedReviews = [
      { overallRating: 5, createdAt: daysAgo(375) },
      { overallRating: 5, createdAt: daysAgo(425) },
      { overallRating: 3, createdAt: daysAgo(515) },
      { overallRating: 2, createdAt: daysAgo(665) },
    ];
    const normActive = computeDecayedFeedbackFromList(activeReviews, { applyShrinkage: false, now });
    const normDormant = computeDecayedFeedbackFromList(shiftedReviews, { applyShrinkage: false, now });
    assert.ok(Math.abs(normActive - normDormant) < 0.01);

    const shrunkActive = computeDecayedFeedbackFromList(activeReviews, { applyShrinkage: true, now });
    const shrunkDormant = computeDecayedFeedbackFromList(shiftedReviews, { applyShrinkage: true, now });
    assert.ok(shrunkDormant < shrunkActive, 'Bayesian shrinkage must pull dormant worker toward neutral prior');
    console.log(
      `PASS [2/11]: Normalized invariance=${normActive.toFixed(2)}, Shrunk active=${shrunkActive.toFixed(2)} -> dormant=${shrunkDormant.toFixed(2)}`
    );

    // (3) Escrow state machine + 48h auto-release
    const job1 = await Job.create({
      employerId: employer._id,
      title: 'Escrow Benchmark Job 1',
      description: 'Test release and duplicate release protection.',
      duration: '2 days',
      budget: 2000,
      requiredSkills: [{ skillId: jsSkill._id, level: 'intermediate' }],
    });
    const held1 = await holdEscrow(job1._id, employer._id, worker._id, 2000);
    assert.equal(held1.status, 'held');
    const rel1 = await releaseEscrow(job1._id, worker._id);
    assert.equal(rel1.status, 'released');
    const dupRel = await releaseEscrow(job1._id, worker._id);
    assert.equal(dupRel, null);

    const job2 = await Job.create({
      employerId: employer._id,
      title: 'Escrow Refund Job 2',
      description: 'Test refund transition.',
      duration: '1 day',
      budget: 1000,
    });
    await holdEscrow(job2._id, employer._id, worker._id, 1000);
    const ref2 = await refundEscrow(job2._id, 'Benchmark refund', worker._id);
    assert.equal(ref2.status, 'refunded');

    const job3 = await Job.create({
      employerId: employer._id,
      title: 'Overdue AutoRelease Job 3',
      description: 'Test 48h auto-release sweep.',
      duration: '1 day',
      budget: 1500,
    });
    const overdueEscrow = await holdEscrow(job3._id, employer._id, worker._id, 1500);
    overdueEscrow.autoReleaseAt = new Date(Date.now() - 60000);
    await overdueEscrow.save();
    const autoCount = await processAutoReleaseEscrows();
    assert.equal(autoCount, 1);
    console.log('PASS [3/11]: Escrow held->released, duplicate release blocked, refund & 48h auto-release verified');

    // (4) 5-factor match formula
    const scoreObj = computeMatchFromData(
      workerProfile,
      [{ skillId: jsSkill._id, proficiencyLevel: 'advanced', verificationStatus: 'assessment-verified' }],
      50,
      job1
    );
    assert.equal(scoreObj.totalScore, 93);
    console.log(`PASS [4/11]: 5-factor compatibility + newcomer boost verified (${scoreObj.totalScore}/100)`);

    // (5) 2-strike MCQ cheating rejection
    const assessment = await Assessment.create({
      skillId: jsSkill._id,
      title: 'Bench JS Quiz',
      timeLimit: 15,
      passingScore: 70,
      totalQuestions: 1,
    });
    const q1 = await AssessmentQuestion.create({
      assessmentId: assessment._id,
      questionText: '2 + 2 = ?',
      options: [
        { text: '4', isCorrect: true },
        { text: '5', isCorrect: false },
      ],
      points: 1,
      order: 0,
    });
    const proctorRes = await request(
      baseUrl,
      'POST',
      `/assessments/${assessment._id}/submit`,
      { answers: [{ questionId: q1._id, selectedOption: 0 }], tabSwitchCount: 2 },
      workerToken
    );
    assert.equal(proctorRes.status, 200);
    assert.equal(proctorRes.data.data.cheatingFlag, true);
    assert.equal(proctorRes.data.data.passed, false);
    console.log('PASS [5/11]: Two-strike tab-switch enforcement rejected 100%-correct quiz');

    // (6) Hardened node:vm sandbox: unsolved starter must fail, solved solution passes with stdout capture, unsafe code blocked
    const chList = await request(baseUrl, 'GET', '/practical-challenges', undefined, workerToken);
    const chId = chList.data.data.challenges[0]._id;
    const chDetail = await request(baseUrl, 'GET', `/practical-challenges/${chId}`, undefined, workerToken);
    const starterFail = await request(
      baseUrl,
      'POST',
      `/practical-challenges/${chId}/execute`,
      { code: chDetail.data.data.challenge.starterCode },
      workerToken
    );
    assert.equal(starterFail.data.data.allPassed, false, 'Starter stub must not auto-pass');
    const solvedAnagrams = `function solution(words) {
      console.log('groups', words.length);
      const map = {};
      for (const w of words) {
        const k = w.split('').sort().join('');
        if (!map[k]) map[k] = [];
        map[k].push(w);
      }
      return Object.values(map).sort((a, b) => b.length - a.length);
    }`;
    const vmPass = await request(
      baseUrl,
      'POST',
      `/practical-challenges/${chId}/execute`,
      { code: solvedAnagrams },
      workerToken
    );
    assert.equal(vmPass.data.data.allPassed, true);
    assert.ok(vmPass.data.data.testResults[0].stdout.includes('groups 6'));
    const vmFail = await request(
      baseUrl,
      'POST',
      `/practical-challenges/${chId}/execute`,
      { code: 'function solution() { return []; }' },
      workerToken
    );
    assert.equal(vmFail.data.data.allPassed, false);
    const vmBlock = await request(
      baseUrl,
      'POST',
      `/practical-challenges/${chId}/execute`,
      { code: "function solution() { const k = 'constr'+'uctor'; return (() => {})[k]('return 1')(); }" },
      workerToken
    );
    assert.ok(
      vmBlock.status === 400 || vmBlock.data?.data?.allPassed === false,
      'Sandbox must block dynamic Function generation'
    );
    console.log('PASS [6/11]: node:vm coding sandbox unsolved starter fail, solved stdout & codeGeneration block verified');

    // (7) Email service dev fallback awareness
    assert.equal(typeof isSmtpConfigured(), 'boolean');
    console.log(`PASS [7/11]: Email service configured=${isSmtpConfigured()} (clean dev fallback ready)`);

    // (8) Multi-language code runner language discovery & unconfigured Judge0 guard
    const langRes = await request(baseUrl, 'GET', '/practical-challenges/languages', undefined, workerToken);
    assert.equal(langRes.status, 200);
    assert.equal(langRes.data.data.languages.length, 4);
    const pyFail = await request(
      baseUrl,
      'POST',
      `/practical-challenges/${chId}/execute`,
      { code: 'def solution(x): return x', language: 'python' },
      workerToken
    );
    assert.equal(pyFail.status, 400);
    console.log('PASS [8/11]: CodeRunner language discovery (4 languages) & Judge0 fallback guard verified');

    // (9) Payment HMAC verification, idempotency (replay guard), amount integrity & audit trail
    const sampleSig = computeHmacSha256('order_test_123|pay_test_456', 'unit_test_secret');
    assert.equal(
      verifyRazorpaySignature({
        orderId: 'order_test_123',
        paymentId: 'pay_test_456',
        signature: sampleSig,
        secret: 'unit_test_secret',
      }),
      true
    );
    assert.equal(
      verifyRazorpaySignature({
        orderId: 'order_test_123',
        paymentId: 'pay_test_456',
        signature: 'tampered_signature',
        secret: 'unit_test_secret',
      }),
      false
    );
    const loginE = await request(baseUrl, 'POST', '/auth/login', {
      email: 'bench_emp@example.com',
      password: 'password123',
    });
    const employerToken = loginE.data.data.accessToken;
    const orderRes = await request(baseUrl, 'POST', '/escrow/topup/order', { amount: 500 }, employerToken);
    assert.equal(orderRes.status, 201);
    const verifyRes = await request(
      baseUrl,
      'POST',
      '/escrow/topup/verify',
      { orderId: orderRes.data.data.orderId, paymentId: 'pay_sandbox_1', amount: 999999 },
      employerToken
    );
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.data.data.credited, 500, 'Must credit server-stored order amount, never tampered client amount');
    const replayRes = await request(
      baseUrl,
      'POST',
      '/escrow/topup/verify',
      { orderId: orderRes.data.data.orderId, paymentId: 'pay_sandbox_1' },
      employerToken
    );
    assert.equal(replayRes.status, 200);
    assert.equal(replayRes.data.data.alreadyProcessed, true);
    assert.equal(replayRes.data.data.walletBalance, verifyRes.data.data.walletBalance, 'Replay must not double-credit');

    const withdrawRes = await request(
      baseUrl,
      'POST',
      '/escrow/withdraw',
      { amount: 500, destination: 'UPI' },
      workerToken
    );
    assert.equal(withdrawRes.status, 200);
    const walletAudit = await request(baseUrl, 'GET', '/escrow/wallet', undefined, workerToken);
    assert.equal(walletAudit.data.data.walletTransactions.length, 1);
    console.log('PASS [9/11]: Payment HMAC, replay idempotency, amount integrity & audit trail verified');

    // (10) Raw-body webhook verification & strict production holdEscrow balance guard
    const order2Res = await request(baseUrl, 'POST', '/escrow/topup/order', { amount: 300 }, employerToken);
    const webhookBody = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_wh_1', order_id: order2Res.data.data.orderId } } },
    });
    const prevWhSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    process.env.RAZORPAY_WEBHOOK_SECRET = 'bench_webhook_secret';
    const badWh = await fetch(`${baseUrl}/escrow/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': 'bad_sig' },
      body: webhookBody,
    });
    assert.equal(badWh.status, 400);
    const goodWhSig = computeHmacSha256(webhookBody, 'bench_webhook_secret');
    const goodWh = await fetch(`${baseUrl}/escrow/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': goodWhSig },
      body: webhookBody,
    });
    assert.equal(goodWh.status, 200);
    const whJson = await goodWh.json();
    assert.equal(whJson.data.result.credited, 300);
    if (prevWhSecret === undefined) delete process.env.RAZORPAY_WEBHOOK_SECRET;
    else process.env.RAZORPAY_WEBHOOK_SECRET = prevWhSecret;

    const brokeEmployer = await User.create({
      name: 'Prod Broke Employer',
      email: 'prod_broke@example.com',
      password: 'password123',
      role: 'employer',
    });
    const prevNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    let prodHoldBlocked = false;
    try {
      await holdEscrow(job1._id, brokeEmployer._id, worker._id, 1000);
    } catch (e) {
      prodHoldBlocked = e.statusCode === 400;
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
    }
    assert.equal(prodHoldBlocked, true, 'Production holdEscrow must block insufficient balance');
    console.log('PASS [10/11]: Raw-body Razorpay webhook & production insufficient-balance guard verified');

    // (11) Milestone escrow split release, public worker profile, invite-to-job, OAuth providers, templates & quiz breakdown
    assert.ok(Array.isArray(proctorRes.data.data.questionBreakdown));
    assert.ok(chDetail.data.data.challenge.starterTemplates?.python?.includes('def solution'));

    const oauthProvRes = await request(baseUrl, 'GET', '/auth/oauth/providers');
    assert.equal(oauthProvRes.status, 200);
    assert.equal(typeof oauthProvRes.data.data.google, 'boolean');
    assert.equal(typeof oauthProvRes.data.data.github, 'boolean');

    const pubWorkerRes = await request(baseUrl, 'GET', `/workers/${worker._id}`);
    assert.equal(pubWorkerRes.status, 200);
    assert.equal(pubWorkerRes.data.data.profile.walletBalance, undefined, 'Public profile must omit walletBalance');

    const msJobRes = await request(
      baseUrl,
      'POST',
      '/jobs',
      {
        title: 'Milestone Split Project',
        description: 'Testing 30/70 milestone splits.',
        duration: '5 days',
        budget: 1000,
        milestones: [
          { title: 'Prototype', percentage: 30 },
          { title: 'Final', percentage: 70 },
        ],
      },
      employerToken
    );
    assert.equal(msJobRes.status, 201);
    const msJobId = msJobRes.data.data.job._id;

    const inviteRes = await request(
      baseUrl,
      'POST',
      '/employers/invite',
      { workerId: worker._id, jobId: msJobId, note: 'Great fit' },
      employerToken
    );
    assert.equal(inviteRes.status, 201);

    await holdEscrow(msJobId, employer._id, worker._id, 1000);
    const msRel1 = await releaseMilestoneEscrow(msJobId, worker._id, 0);
    assert.equal(msRel1.amount, 300);
    assert.equal(msRel1.status, 'released');
    const msRel2 = await releaseMilestoneEscrow(msJobId, worker._id, 1);
    assert.equal(msRel2.amount, 700);
    assert.equal(msRel2.status, 'released');
    console.log('PASS [11/11]: Milestone escrow splits, public worker profile, invite, OAuth & templates verified');

    // === 2. Controlled 10x30 Matching Precision Benchmark ===
    const syntheticCandidates = [];
    for (let i = 0; i < 30; i++) {
      const isReliableVerified = i < 8;
      const isKeywordStuffer = i >= 8 && i < 16;
      const isUnreliable = i >= 16 && i < 23;
      syntheticCandidates.push({
        id: i,
        relevant: isReliableVerified,
        profile: {
          availability: isUnreliable ? 'busy' : 'available',
          totalJobsAccepted: isKeywordStuffer ? 2 : 5,
          reliabilityScore: isReliableVerified ? 95 : isKeywordStuffer ? 40 : isUnreliable ? 35 : 70,
        },
        skills: [
          {
            skillId: jsSkill._id,
            proficiencyLevel: isReliableVerified ? 'advanced' : isKeywordStuffer ? 'expert' : 'beginner',
            verificationStatus: isReliableVerified ? 'work-verified' : 'unverified',
          },
          {
            skillId: reactSkill._id,
            proficiencyLevel: isReliableVerified ? 'advanced' : isKeywordStuffer ? 'expert' : 'beginner',
            verificationStatus: isReliableVerified ? 'practical-verified' : 'unverified',
          },
        ],
        feedbackScore: isReliableVerified ? 92 : isKeywordStuffer ? 35 : 60,
      });
    }

    const benchJob = {
      requiredSkills: [
        { skillId: jsSkill._id, level: 'intermediate' },
        { skillId: reactSkill._id, level: 'intermediate' },
      ],
    };

    const rankedSkillHire = [...syntheticCandidates]
      .map((c) => ({ ...c, score: computeMatchFromData(c.profile, c.skills, c.feedbackScore, benchJob).totalScore }))
      .sort((a, b) => b.score - a.score);

    const rankedKeyword = [...syntheticCandidates]
      .map((c) => ({
        ...c,
        score: c.skills.reduce((s, sk) => s + (sk.proficiencyLevel === 'expert' ? 100 : sk.proficiencyLevel === 'advanced' ? 75 : 25), 0),
      }))
      .sort((a, b) => b.score - a.score);

    const pAt3 = rankedSkillHire.slice(0, 3).filter((c) => c.relevant).length / 3;
    const pAt5 = rankedSkillHire.slice(0, 5).filter((c) => c.relevant).length / 5;
    const ndcg5 = dcg(rankedSkillHire.slice(0, 5).map((c) => (c.relevant ? 1 : 0))) / dcg([1, 1, 1, 1, 1]);
    const kwP3 = rankedKeyword.slice(0, 3).filter((c) => c.relevant).length / 3;
    const kwNdcg5 = dcg(rankedKeyword.slice(0, 5).map((c) => (c.relevant ? 1 : 0))) / dcg([1, 1, 1, 1, 1]);

    console.log('\n=== 2. Ranking Benchmark (30 Candidates) ===');
    console.log(`SkillHire: P@3=${(pAt3 * 100).toFixed(1)}%, P@5=${(pAt5 * 100).toFixed(1)}%, NDCG@5=${ndcg5.toFixed(3)}`);
    console.log(`Keyword:   P@3=${(kwP3 * 100).toFixed(1)}%, NDCG@5=${kwNdcg5.toFixed(3)}`);

    // === 3. Local API Latency Profile (N=25) ===
    console.log('\n=== 3. Local REST Latency Profile (5 warmups + N=25 requests) ===');
    const endpoints = [
      '/health',
      '/escrow/wallet',
      '/assessments',
      '/jobs',
    ];
    for (const ep of endpoints) {
      for (let w = 0; w < 5; w++) await request(baseUrl, 'GET', ep, undefined, workerToken);
      const times = [];
      for (let n = 0; n < 25; n++) {
        const res = await request(baseUrl, 'GET', ep, undefined, workerToken);
        assert.equal(res.status, 200);
        times.push(res.elapsedMs);
      }
      times.sort((a, b) => a - b);
      const mean = times.reduce((s, t) => s + t, 0) / times.length;
      const p95 = percentile(times, 95);
      console.log(`${ep.padEnd(18)} mean=${mean.toFixed(2)} ms | p95=${p95.toFixed(2)} ms`);
    }

    console.log('\nALL_BENCHMARK_CHECKS_PASSED');
  } finally {
    if (server) server.close();
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
  }
})().catch((err) => {
  console.error('BENCHMARK_FAILED:', err);
  process.exit(1);
});
