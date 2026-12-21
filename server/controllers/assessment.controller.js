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
        verificationStreak: ws.verificationStreak || 0,
        ...cycle,
      };
    });

  const remindersDueSoon = schedule.filter((s) => s.status === 'pending' && s.hasAssessment && s.daysRemaining <= 2);
  const totalStreak = schedule.reduce((max, s) => Math.max(max, s.verificationStreak || 0), 0);

  // Create deduplicated 48h reminder notification per skill cycle
  if (remindersDueSoon.length > 0) {
    const Notification = require('../models/Notification');
    const { createNotification } = require('../services/notification.service');
    for (const item of remindersDueSoon) {
      const title = `Skill Check Due Soon: ${item.skill?.name || 'Skill'}`;
      const exists = await Notification.findOne({
        userId: req.user._id,
        title,
        relatedId: item.workerSkillId,
      });
      if (!exists) {
        await createNotification(
          req.user._id,
          'system',
          title,
          `Complete your ${item.skill?.name} bi-weekly assessment within ${item.daysRemaining} day(s) to keep your streak.`,
          'skill',
          item.workerSkillId
        );
      }
    }
  }

  apiResponse(res, 200, true, 'Assessment schedule retrieved', {
    cycleDays: CYCLE_DAYS,
    windowDays: WINDOW_DAYS,
    totalStreak,
    remindersDueSoonCount: remindersDueSoon.length,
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

    // Auto-calculate proficiency level from score & hard-question accuracy
    const hardStat = difficultyBreakdown.hard || { correct: 0, total: 0 };
    const hardPct = hardStat.total > 0 ? Math.round((hardStat.correct / hardStat.total) * 100) : percentage;
    const rank = { beginner: 1, intermediate: 2, advanced: 3, expert: 4 };
    const earnedLevel = (percentage >= 90 && hardPct >= 60)
      ? 'expert'
      : percentage >= 80
      ? 'advanced'
      : 'intermediate';
    const nextLevel = existingSkill && (rank[existingSkill.proficiencyLevel] || 1) > rank[earnedLevel]
      ? existingSkill.proficiencyLevel
      : earnedLevel;

    // On-time streak increment (reset to 1 if overdue)
    const wasOnTime = !existingSkill?.cycleDueAt || Date.now() <= new Date(existingSkill.cycleDueAt).getTime();
    const nextStreak = wasOnTime ? (existingSkill?.verificationStreak || 0) + 1 : 1;

    await WorkerSkill.findOneAndUpdate(
      { workerId: req.user._id, skillId: skillObjectId },
      {
        $set: {
          verificationStatus: nextStatus,
          proficiencyLevel: nextLevel,
          verificationStreak: nextStreak,
          assessmentScore: Math.max(existingSkill?.assessmentScore || 0, percentage),
          ...cycleUpdates,
        },
        $inc: { cycleNumber: 1 },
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

// Admin: Assessment analytics summary (attempts, pass rate, flagged, certificates)
const getAdminAnalytics = asyncHandler(async (_req, res) => {
  await ensureDefaultAssessments();
  const [assessments, results, certs] = await Promise.all([
    Assessment.find({ isActive: true }).populate('skillId', 'name category'),
    AssessmentResult.find({}).select('assessmentId percentage passed cheatingFlag'),
    SkillCertificate.find({}).select('assessmentId sourceType'),
  ]);

  const totalAttempts = results.length;
  const totalPassed = results.filter((r) => r.passed).length;
  const totalFlagged = results.filter((r) => r.cheatingFlag).length;
  const passRate = totalAttempts > 0 ? Math.round((totalPassed / totalAttempts) * 100) : 0;

  const byAssessment = assessments.map((a) => {
    const aId = a._id.toString();
    const rows = results.filter((r) => r.assessmentId.toString() === aId);
    const passed = rows.filter((r) => r.passed).length;
    const flagged = rows.filter((r) => r.cheatingFlag).length;
    const avgScore = rows.length > 0
      ? Math.round(rows.reduce((sum, r) => sum + (r.percentage || 0), 0) / rows.length)
      : 0;
    return {
      assessmentId: a._id,
      title: a.title,
      skillName: a.skillId?.name || 'Skill',
      questionBankSize: a.totalQuestions || 0,
      attempts: rows.length,
      passed,
      flagged,
      passRate: rows.length > 0 ? Math.round((passed / rows.length) * 100) : 0,
      avgScore,
    };
  });

  apiResponse(res, 200, true, 'Assessment analytics retrieved', {
    summary: {
      totalAssessments: assessments.length,
      totalQuestions: assessments.reduce((sum, a) => sum + (a.totalQuestions || 0), 0),
      totalAttempts,
      totalPassed,
      totalFlagged,
      passRate,
      certificatesIssued: certs.length,
      practicalCertificates: certs.filter((c) => c.sourceType === 'practical').length,
    },
    byAssessment,
  });
});

// Admin: Flagged proctoring attempts (tab-switch violations)
const getFlaggedAttempts = asyncHandler(async (_req, res) => {
  const flagged = await AssessmentResult.find({ cheatingFlag: true })
    .populate('workerId', 'name email')
    .populate('assessmentId', 'title')
    .sort({ completedAt: -1 })
    .limit(50);
  apiResponse(res, 200, true, 'Flagged attempts retrieved', { flagged });
});

// Admin: Get full question bank for an assessment (includes correct answers)
const getAssessmentQuestionsAdmin = asyncHandler(async (req, res) => {
  const assessment = await Assessment.findById(req.params.id).populate('skillId', 'name');
  if (!assessment) return apiResponse(res, 404, false, 'Assessment not found');
  const questions = await AssessmentQuestion.find({ assessmentId: assessment._id }).sort({ order: 1, createdAt: 1 });
  apiResponse(res, 200, true, 'Questions retrieved', { assessment, questions });
});

// Admin: Add question to an assessment
const addAssessmentQuestion = asyncHandler(async (req, res) => {
  const { questionText, options, difficulty = 'medium', points = 1 } = req.body;
  if (!questionText || !String(questionText).trim() || !Array.isArray(options) || options.length < 2) {
    return apiResponse(res, 400, false, 'Question text and at least 2 options are required');
  }
  if (!options.some((o) => o && o.isCorrect)) {
    return apiResponse(res, 400, false, 'At least one option must be marked correct');
  }
  const assessment = await Assessment.findById(req.params.id);
  if (!assessment) return apiResponse(res, 404, false, 'Assessment not found');

  const count = await AssessmentQuestion.countDocuments({ assessmentId: assessment._id });
  const question = await AssessmentQuestion.create({
    assessmentId: assessment._id,
    questionText: String(questionText).trim(),
    options: options.map((o) => ({ text: String(o.text || '').trim(), isCorrect: Boolean(o.isCorrect) })),
    difficulty: ['easy', 'medium', 'hard'].includes(difficulty) ? difficulty : 'medium',
    points: Math.max(1, Number(points) || 1),
    order: count,
  });
  assessment.totalQuestions = count + 1;
  await assessment.save();
  apiResponse(res, 201, true, 'Question added', { question, totalQuestions: assessment.totalQuestions });
});

// Admin: Update a question
const updateAssessmentQuestion = asyncHandler(async (req, res) => {
  const { questionText, options, difficulty, points } = req.body;
  const question = await AssessmentQuestion.findOne({ _id: req.params.questionId, assessmentId: req.params.id });
  if (!question) return apiResponse(res, 404, false, 'Question not found');

  if (typeof questionText === 'string' && questionText.trim()) {
    question.questionText = questionText.trim();
  }
  if (Array.isArray(options) && options.length >= 2) {
    if (!options.some((o) => o && o.isCorrect)) {
      return apiResponse(res, 400, false, 'At least one option must be marked correct');
    }
    question.options = options.map((o) => ({ text: String(o.text || '').trim(), isCorrect: Boolean(o.isCorrect) }));
  }
  if (['easy', 'medium', 'hard'].includes(difficulty)) {
    question.difficulty = difficulty;
  }
  if (points !== undefined) {
    question.points = Math.max(1, Number(points) || 1);
  }
  await question.save();
  apiResponse(res, 200, true, 'Question updated', { question });
});

// Admin: Delete a question
const deleteAssessmentQuestion = asyncHandler(async (req, res) => {
  const deleted = await AssessmentQuestion.findOneAndDelete({ _id: req.params.questionId, assessmentId: req.params.id });
  if (!deleted) return apiResponse(res, 404, false, 'Question not found');
  const totalQuestions = await AssessmentQuestion.countDocuments({ assessmentId: req.params.id });
  await Assessment.findByIdAndUpdate(req.params.id, { totalQuestions });
  apiResponse(res, 200, true, 'Question deleted', { totalQuestions });
});

module.exports = {
  getAssessments,
  getMySchedule,
  getAssessmentById,
  submitAssessment,
  getMyResults,
  getMyCertificates,
  verifyCertificate,
  getAdminAnalytics,
  getFlaggedAttempts,
  getAssessmentQuestionsAdmin,
  addAssessmentQuestion,
  updateAssessmentQuestion,
  deleteAssessmentQuestion,
  createAssessment,
};
