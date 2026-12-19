const Assessment = require('../models/Assessment');
const AssessmentQuestion = require('../models/AssessmentQuestion');
const AssessmentResult = require('../models/AssessmentResult');
const AssessmentAttempt = require('../models/AssessmentAttempt');
const SkillCertificate = require('../models/SkillCertificate');
const WorkerSkill = require('../models/WorkerSkill');
const Skill = require('../models/Skill');
const { ensureDefaultAssessments } = require('../seeders/assessmentCatalog');
const {
  CYCLE_DAYS,
  WINDOW_DAYS,
  QUESTIONS_PER_ATTEMPT,
  MAX_RETAKES,
  MAX_ATTEMPTS_PER_CYCLE,
  pickQuestionsForUser,
  applyOptionOrder,
  generateCertificateId,
  computeCycleState,
  advanceCycleAfterPass,
} = require('../services/assessmentCycle.service');
const { asyncHandler, apiResponse } = require('../utils/helpers');

const buildWeakAreas = (difficultyBreakdown) => {
  const weak = [];
  for (const level of ['easy', 'medium', 'hard']) {
    const stat = difficultyBreakdown[level];
    if (stat && stat.total > 0) {
      const pct = Math.round((stat.correct / stat.total) * 100);
      if (pct < 70) {
        weak.push(`${level.charAt(0).toUpperCase() + level.slice(1)} questions (${stat.correct}/${stat.total})`);
      }
    }
  }
  return weak;
};

// List available assessments with worker attempt/certificate status
const getAssessments = asyncHandler(async (req, res) => {
  await ensureDefaultAssessments();
  const assessments = await Assessment.find({ isActive: true }).populate('skillId');

  if (req.user.role === 'worker') {
    const [results, attempts, certs, workerSkills] = await Promise.all([
      AssessmentResult.find({ workerId: req.user._id }),
      AssessmentAttempt.find({ workerId: req.user._id, status: 'submitted' }),
      SkillCertificate.find({ workerId: req.user._id }).sort({ issuedAt: -1 }),
      WorkerSkill.find({ workerId: req.user._id }),
    ]);

    const cycleBySkill = new Map(workerSkills.map((ws) => [ws.skillId?.toString(), ws.cycleNumber || 1]));

    const assessmentsWithResults = assessments.map((a) => {
      const aId = a._id.toString();
      const sId = a.skillId?._id?.toString();
      const cycleNumber = cycleBySkill.get(sId) || 1;
      const result = results.filter((r) => r.assessmentId.toString() === aId);
      const bestResult = result.sort((x, y) => y.percentage - x.percentage)[0] || null;
      const cycleAttempts = attempts.filter(
        (att) => att.assessmentId.toString() === aId && att.cycleNumber === cycleNumber
      );
      const latestCert = certs.find((c) => c.assessmentId.toString() === aId) || null;
      const skillPassed = !!(bestResult?.passed && latestCert && new Date(latestCert.validUntil) > new Date());
      const attemptsUsed = cycleAttempts.length;
      const retakesRemaining = skillPassed ? 0 : Math.max(0, MAX_ATTEMPTS_PER_CYCLE - attemptsUsed);

      return {
        ...a.toObject(),
        myBestResult: bestResult,
        skillPassed,
        attemptsUsed,
        maxAttempts: MAX_ATTEMPTS_PER_CYCLE,
        maxRetakes: MAX_RETAKES,
        retakesRemaining,
        questionsPerAttempt: Math.min(QUESTIONS_PER_ATTEMPT, a.totalQuestions || QUESTIONS_PER_ATTEMPT),
        certificateId: latestCert?.certificateId || null,
      };
    });

    return apiResponse(res, 200, true, 'Assessments retrieved', { assessments: assessmentsWithResults });
  }

  apiResponse(res, 200, true, 'Assessments retrieved', { assessments });
});

// Worker's bi-weekly schedule (one entry per added skill)
const getMySchedule = asyncHandler(async (req, res) => {
  await ensureDefaultAssessments();
  const [workerSkills, assessments, certs] = await Promise.all([
    WorkerSkill.find({ workerId: req.user._id }).populate('skillId'),
    Assessment.find({ isActive: true }),
    SkillCertificate.find({ workerId: req.user._id }).sort({ issuedAt: -1 }),
  ]);

  const assessmentBySkillId = {};
  assessments.forEach((a) => {
    if (a.skillId) assessmentBySkillId[a.skillId.toString()] = a;
  });

  const certBySkillId = {};
  certs.forEach((c) => {
    const key = c.skillId.toString();
    if (!certBySkillId[key]) certBySkillId[key] = c;
  });

  const schedule = workerSkills
    .filter((ws) => ws.skillId)
    .map((ws) => {
      const skillId = ws.skillId._id.toString();
      const assessment = assessmentBySkillId[skillId] || null;
      const cycle = computeCycleState(ws);
      const latestCert = certBySkillId[skillId] || null;
      return {
        workerSkillId: ws._id,
        skill: ws.skillId,
        proficiencyLevel: ws.proficiencyLevel,
        verificationStatus: ws.verificationStatus,
        assessmentScore: ws.assessmentScore || 0,
        lastVerifiedAt: ws.lastVerifiedAt || null,
        hasAssessment: !!assessment,
        assessmentId: assessment?._id || null,
        assessmentTitle: assessment?.title || null,
        questionsPerAttempt: assessment ? Math.min(QUESTIONS_PER_ATTEMPT, assessment.totalQuestions || QUESTIONS_PER_ATTEMPT) : 0,
        certificateId: latestCert?.certificateId || null,
        ...cycle,
      };
    });

  apiResponse(res, 200, true, 'Assessment schedule retrieved', {
    cycleDays: CYCLE_DAYS,
    windowDays: WINDOW_DAYS,
    schedule,
  });
});

// Get assessment details (assigns up to 25 balanced randomized questions per user/attempt)
const getAssessmentById = asyncHandler(async (req, res) => {
  const assessment = await Assessment.findById(req.params.id).populate('skillId');
  if (!assessment) return apiResponse(res, 404, false, 'Assessment not found');

  const allQuestions = await AssessmentQuestion.find({ assessmentId: req.params.id })
    .select('-options.isCorrect')
    .sort({ order: 1 });

  if (req.user.role !== 'worker') {
    return apiResponse(res, 200, true, 'Assessment retrieved', { assessment, questions: allQuestions });
  }

  const workerSkill = assessment.skillId
    ? await WorkerSkill.findOne({ workerId: req.user._id, skillId: assessment.skillId._id })
    : null;
  const cycleNumber = workerSkill?.cycleNumber || 1;

  // Check if worker already passed and holds an active certificate for this cycle window
  const activeCert = await SkillCertificate.findOne({
    workerId: req.user._id,
    assessmentId: assessment._id,
    validUntil: { $gt: new Date() },
  }).sort({ issuedAt: -1 });

  if (activeCert) {
    return apiResponse(res, 409, false, 'Skill Passed. You already hold an active certificate for this cycle.', {
      skillPassed: true,
      certificateId: activeCert.certificateId,
      validUntil: activeCert.validUntil,
    });
  }

  const cycleAttempts = await AssessmentAttempt.find({
    workerId: req.user._id,
    assessmentId: assessment._id,
    cycleNumber,
  }).sort({ attemptNumber: 1 });

  let attempt = cycleAttempts.find((a) => a.status === 'in_progress');
  const submittedCount = cycleAttempts.filter((a) => a.status === 'submitted').length;

  if (!attempt && submittedCount >= MAX_ATTEMPTS_PER_CYCLE) {
    return apiResponse(
      res,
      403,
      false,
      `Attempt limit reached (1 main + ${MAX_RETAKES} retakes used). You can retry in the next 14-day cycle.`,
      { attemptsExhausted: true, maxAttempts: MAX_ATTEMPTS_PER_CYCLE }
    );
  }

  if (!attempt) {
    const attemptNumber = submittedCount + 1;
    const { selected, optionOrders } = pickQuestionsForUser(
      allQuestions,
      req.user._id.toString(),
      assessment._id.toString(),
      cycleNumber,
      attemptNumber
    );
    attempt = await AssessmentAttempt.create({
      workerId: req.user._id,
      assessmentId: assessment._id,
      cycleNumber,
      attemptNumber,
      assignedQuestionIds: selected.map((q) => q._id),
      optionOrders,
      status: 'in_progress',
    });
  }

  const qMap = new Map(allQuestions.map((q) => [q._id.toString(), q.toObject()]));
  const orderMap = new Map((attempt.optionOrders || []).map((o) => [o.questionId.toString(), o.order]));

  const questions = (attempt.assignedQuestionIds || [])
    .map((id) => {
      const q = qMap.get(id.toString());
      return q ? applyOptionOrder(q, orderMap.get(id.toString())) : null;
    })
    .filter(Boolean);

  apiResponse(res, 200, true, 'Assessment retrieved', {
    assessment,
    questions,
    cycleNumber,
    attemptNumber: attempt.attemptNumber,
    maxAttempts: MAX_ATTEMPTS_PER_CYCLE,
    retakesRemaining: Math.max(0, MAX_ATTEMPTS_PER_CYCLE - attempt.attemptNumber),
    totalBankSize: allQuestions.length,
  });
});

// Submit assessment answers
const submitAssessment = asyncHandler(async (req, res) => {
  const { answers, timeTaken = 0 } = req.body;
  const tabSwitchCount = Math.max(0, Number(req.body.tabSwitchCount) || 0);
  if (!Array.isArray(answers)) {
    return apiResponse(res, 400, false, 'Answers array is required');
  }
  const assessment = await Assessment.findById(req.params.id).populate('skillId');
  if (!assessment) return apiResponse(res, 404, false, 'Assessment not found');

  const allQuestions = await AssessmentQuestion.find({ assessmentId: req.params.id });
  const skillObjectId = assessment.skillId?._id || assessment.skillId;
  const workerSkill = skillObjectId
    ? await WorkerSkill.findOne({ workerId: req.user._id, skillId: skillObjectId })
    : null;
  const cycleNumber = workerSkill?.cycleNumber || 1;

  const activeAttempt = await AssessmentAttempt.findOne({
    workerId: req.user._id,
    assessmentId: assessment._id,
    cycleNumber,
    status: 'in_progress',
  });

  if (activeAttempt) {
    const existingCert = await SkillCertificate.findOne({
      workerId: req.user._id,
      assessmentId: assessment._id,
      validUntil: { $gt: new Date() },
    });
    if (existingCert) {
      return apiResponse(res, 409, false, 'Skill Passed. Retake is locked for this cycle.', {
        skillPassed: true,
        certificateId: existingCert.certificateId,
      });
    }
  }

  const orderMap = new Map(
    (activeAttempt?.optionOrders || []).map((o) => [o.questionId.toString(), o.order])
  );
  const assignedSet = activeAttempt?.assignedQuestionIds?.length
    ? new Set(activeAttempt.assignedQuestionIds.map((id) => id.toString()))
    : null;
  const questions = assignedSet
    ? allQuestions.filter((q) => assignedSet.has(q._id.toString()))
    : allQuestions;

  let score = 0;
  let totalPoints = 0;
  const processedAnswers = [];
  const rawBreakdown = [];
  const difficultyBreakdown = {
    easy: { correct: 0, total: 0 },
    medium: { correct: 0, total: 0 },
    hard: { correct: 0, total: 0 },
  };

  questions.forEach((q) => {
    totalPoints += q.points;
    const diff = ['easy', 'medium', 'hard'].includes(q.difficulty) ? q.difficulty : 'medium';
    difficultyBreakdown[diff].total += 1;

    const answer = answers.find((a) => a && a.questionId === q._id.toString());
    const submittedIdx = answer && Number.isInteger(answer.selectedOption) ? answer.selectedOption : -1;
    const optionOrder = orderMap.get(q._id.toString());
    const selectedOption = (optionOrder && submittedIdx >= 0 && submittedIdx < optionOrder.length)
      ? optionOrder[submittedIdx]
      : submittedIdx;
    const isCorrect = selectedOption >= 0 && selectedOption < q.options.length && q.options[selectedOption]?.isCorrect;

    if (isCorrect) {
      score += q.points;
      difficultyBreakdown[diff].correct += 1;
    }

    processedAnswers.push({
      questionId: q._id,
      selectedOption,
      isCorrect: !!isCorrect,
    });

    rawBreakdown.push({
      questionId: q._id,
      questionText: q.questionText,
      difficulty: diff,
      isCorrect: !!isCorrect,
      selectedText: selectedOption >= 0 && selectedOption < q.options.length ? q.options[selectedOption]?.text : 'Unanswered',
    });
  });

  const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
  const cheatingFlag = tabSwitchCount >= 2;
  const passed = !cheatingFlag && percentage >= assessment.passingScore;
  const proctorNotes = cheatingFlag
    ? `Flagged: Proctored violation (${tabSwitchCount} tab switches detected). Skill verification denied.`
    : `Clean proctoring verified (${tabSwitchCount} tab switches).`;

  const result = await AssessmentResult.create({
    workerId: req.user._id,
    assessmentId: assessment._id,
    score,
    totalPoints,
    percentage,
    passed,
    answers: processedAnswers,
    timeTaken: timeTaken || 0,
    tabSwitchCount: Number(tabSwitchCount) || 0,
    isProctored: true,
    cheatingFlag,
    proctorNotes,
  });

  if (activeAttempt) {
    activeAttempt.status = 'submitted';
    activeAttempt.passed = passed;
    activeAttempt.submittedAt = new Date();
    await activeAttempt.save();
  }

  let certificate = null;
  if (passed && !cheatingFlag && skillObjectId) {
    const existingSkill = await WorkerSkill.findOne({ workerId: req.user._id, skillId: skillObjectId });
    const higherTiers = ['practical-verified', 'work-verified'];
    const nextStatus = existingSkill && higherTiers.includes(existingSkill.verificationStatus)
      ? existingSkill.verificationStatus
      : 'assessment-verified';
    const cycleUpdates = advanceCycleAfterPass();

    await WorkerSkill.findOneAndUpdate(
      { workerId: req.user._id, skillId: skillObjectId },
      {
        $set: {
          verificationStatus: nextStatus,
          assessmentScore: Math.max(existingSkill?.assessmentScore || 0, percentage),
          ...cycleUpdates,
        },
        $inc: { cycleNumber: 1 },
        $setOnInsert: {
          proficiencyLevel: 'intermediate',
        },
      },
      { upsert: true, returnDocument: 'after' }
    );

    const skillDoc = assessment.skillId?.name ? assessment.skillId : await Skill.findById(skillObjectId);
    const skillName = skillDoc?.name || 'Skill';
    certificate = await SkillCertificate.create({
      certificateId: generateCertificateId(skillName),
      workerId: req.user._id,
      assessmentId: assessment._id,
      skillId: skillObjectId,
      resultId: result._id,
      skillName,
      assessmentTitle: assessment.title,
      scorePercentage: percentage,
      passingScore: assessment.passingScore,
      cycleNumber,
      difficultyBreakdown,
      issuedAt: new Date(),
      validUntil: cycleUpdates.nextCycleAt,
    });
  }

  const allAssessmentResults = await AssessmentResult.find({ assessmentId: assessment._id }).select('percentage');
  const lowerOrEqual = allAssessmentResults.filter((r) => r.percentage <= percentage).length;
  const percentile = allAssessmentResults.length > 0
    ? Math.round((lowerOrEqual / allAssessmentResults.length) * 100)
    : 100;
  const avgTimePerQuestion = questions.length > 0
    ? Math.round((Number(timeTaken) || 0) / questions.length)
    : 0;
  const weakAreas = buildWeakAreas(difficultyBreakdown);

  const submittedCount = await AssessmentAttempt.countDocuments({
    workerId: req.user._id,
    assessmentId: assessment._id,
    cycleNumber,
    status: 'submitted',
  });
  const retakesRemaining = passed ? 0 : Math.max(0, MAX_ATTEMPTS_PER_CYCLE - submittedCount);

  const message = cheatingFlag
    ? 'Assessment terminated: Proctoring violation detected (tab switching).'
    : passed
    ? 'Skill Passed! Certificate issued and skill verified.'
    : retakesRemaining > 0
    ? `Assessment not passed. You have ${retakesRemaining} retake(s) remaining.`
    : 'Assessment not passed. Attempt limit reached for this cycle.';

  apiResponse(res, 200, true, message, {
    result,
    passed,
    skillPassed: passed,
    score,
    totalPoints,
    percentage,
    percentile,
    avgTimePerQuestion,
    weakAreas,
    retakesRemaining,
    attemptsUsed: submittedCount,
    maxAttempts: MAX_ATTEMPTS_PER_CYCLE,
    certificate,
    cheatingFlag,
    tabSwitchCount,
    passingScore: assessment.passingScore,
    difficultyBreakdown,
    questionBreakdown: rawBreakdown,
  });
});

// Worker's assessment results
const getMyResults = asyncHandler(async (req, res) => {
  const results = await AssessmentResult.find({ workerId: req.user._id })
    .populate({ path: 'assessmentId', populate: { path: 'skillId' } })
    .sort({ completedAt: -1 });
  apiResponse(res, 200, true, 'Assessment results retrieved', { results });
});

// Worker's certificates
const getMyCertificates = asyncHandler(async (req, res) => {
  const certificates = await SkillCertificate.find({ workerId: req.user._id })
    .sort({ issuedAt: -1 });
  apiResponse(res, 200, true, 'Certificates retrieved', { certificates });
});

// Public certificate verification endpoint
const verifyCertificate = asyncHandler(async (req, res) => {
  const certId = String(req.params.certificateId || '').trim().toUpperCase();
  const cert = await SkillCertificate.findOne({ certificateId: certId })
    .populate('workerId', 'name location avatar');
  if (!cert) {
    return apiResponse(res, 404, false, 'Certificate not found');
  }
  const isValid = new Date(cert.validUntil) > new Date();
  apiResponse(res, 200, true, 'Certificate verified', {
    certificate: {
      certificateId: cert.certificateId,
      workerName: cert.workerId?.name || 'Verified Worker',
      workerLocation: cert.workerId?.location || '',
      skillName: cert.skillName,
      assessmentTitle: cert.assessmentTitle,
      scorePercentage: cert.scorePercentage,
      passingScore: cert.passingScore,
      cycleNumber: cert.cycleNumber,
      difficultyBreakdown: cert.difficultyBreakdown,
      issuedAt: cert.issuedAt,
      validUntil: cert.validUntil,
      status: isValid ? 'active' : 'renewal_due',
    },
  });
});

// Admin: Create assessment with questions
const createAssessment = asyncHandler(async (req, res) => {
  const { skillId, title, description, type, timeLimit, passingScore, questions } = req.body;

  const assessment = await Assessment.create({
    skillId,
    title,
    description,
    type: type || 'mcq',
    timeLimit: timeLimit || 25,
    passingScore: passingScore || 70,
    totalQuestions: questions ? questions.length : 0,
  });

  if (questions && questions.length > 0) {
    const questionDocs = questions.map((q, index) => ({
      assessmentId: assessment._id,
      questionText: q.questionText,
      options: q.options,
      points: q.points || 1,
      difficulty: q.difficulty || 'medium',
      order: index,
    }));
    await AssessmentQuestion.insertMany(questionDocs);
  }

  apiResponse(res, 201, true, 'Assessment created', { assessment });
});

module.exports = {
  getAssessments,
  getMySchedule,
  getAssessmentById,
  submitAssessment,
  getMyResults,
  getMyCertificates,
  verifyCertificate,
  createAssessment,
};
