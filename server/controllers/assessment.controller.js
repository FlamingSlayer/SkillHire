const Assessment = require('../models/Assessment');
const AssessmentQuestion = require('../models/AssessmentQuestion');
const AssessmentResult = require('../models/AssessmentResult');
const WorkerSkill = require('../models/WorkerSkill');
const { ensureDefaultAssessments } = require('../seeders/assessmentCatalog');
const { asyncHandler, apiResponse } = require('../utils/helpers');

// List available assessments
const getAssessments = asyncHandler(async (req, res) => {
  await ensureDefaultAssessments();
  const assessments = await Assessment.find({ isActive: true }).populate('skillId');
  
  // If worker, include their results
  if (req.user.role === 'worker') {
    const results = await AssessmentResult.find({ workerId: req.user._id });
    const assessmentsWithResults = assessments.map((a) => {
      const result = results.filter((r) => r.assessmentId.toString() === a._id.toString());
      const bestResult = result.sort((x, y) => y.percentage - x.percentage)[0];
      return { ...a.toObject(), myBestResult: bestResult || null };
    });
    return apiResponse(res, 200, true, 'Assessments retrieved', { assessments: assessmentsWithResults });
  }

  apiResponse(res, 200, true, 'Assessments retrieved', { assessments });
});

// Get assessment details (with questions for taking)
const getAssessmentById = asyncHandler(async (req, res) => {
  const assessment = await Assessment.findById(req.params.id).populate('skillId');
  if (!assessment) return apiResponse(res, 404, false, 'Assessment not found');

  const questions = await AssessmentQuestion.find({ assessmentId: req.params.id })
    .select('-options.isCorrect') // Don't expose correct answers
    .sort({ order: 1 });

  apiResponse(res, 200, true, 'Assessment retrieved', { assessment, questions });
});

// Submit assessment answers
const submitAssessment = asyncHandler(async (req, res) => {
  const { answers, timeTaken = 0 } = req.body;
  const tabSwitchCount = Math.max(0, Number(req.body.tabSwitchCount) || 0);
  if (!Array.isArray(answers)) {
    return apiResponse(res, 400, false, 'Answers array is required');
  }
  const assessment = await Assessment.findById(req.params.id);
  if (!assessment) return apiResponse(res, 404, false, 'Assessment not found');

  // Get questions with correct answers
  const questions = await AssessmentQuestion.find({ assessmentId: req.params.id });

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
    const selectedOption = answer && Number.isInteger(answer.selectedOption) ? answer.selectedOption : -1;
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
  
  // Anti-Cheat & AI Proctoring Evaluation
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

  // If passed and not flagged for cheating, update worker skill verification (without downgrading higher tiers)
  if (passed && !cheatingFlag && assessment.skillId) {
    const existingSkill = await WorkerSkill.findOne({ workerId: req.user._id, skillId: assessment.skillId });
    const higherTiers = ['practical-verified', 'work-verified'];
    const nextStatus = existingSkill && higherTiers.includes(existingSkill.verificationStatus)
      ? existingSkill.verificationStatus
      : 'assessment-verified';

    await WorkerSkill.findOneAndUpdate(
      { workerId: req.user._id, skillId: assessment.skillId },
      {
        $set: {
          verificationStatus: nextStatus,
          assessmentScore: Math.max(existingSkill?.assessmentScore || 0, percentage),
        },
        $setOnInsert: {
          proficiencyLevel: 'intermediate',
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
  }

  const message = cheatingFlag
    ? 'Assessment terminated: Proctoring violation detected (tab switching).'
    : passed
    ? 'Assessment passed! Skill verified.'
    : 'Assessment not passed';

  apiResponse(res, 200, true, message, {
    result,
    passed,
    score,
    totalPoints,
    percentage,
    cheatingFlag,
    tabSwitchCount,
    passingScore: assessment.passingScore,
    difficultyBreakdown,
    questionBreakdown: rawBreakdown,
  });
});

// Get worker's assessment results
const getMyResults = asyncHandler(async (req, res) => {
  const results = await AssessmentResult.find({ workerId: req.user._id })
    .populate({
      path: 'assessmentId',
      populate: { path: 'skillId' },
    })
    .sort({ createdAt: -1 });

  apiResponse(res, 200, true, 'Results retrieved', { results });
});

// Admin: Create assessment
const createAssessment = asyncHandler(async (req, res) => {
  const { skillId, title, description, type, timeLimit, passingScore, questions } = req.body;

  const assessment = await Assessment.create({
    skillId, title, description, type,
    timeLimit: timeLimit || 30,
    passingScore: passingScore || 70,
    totalQuestions: questions ? questions.length : 0,
  });

  // Create questions if provided
  if (questions && questions.length > 0) {
    const questionDocs = questions.map((q, i) => ({
      assessmentId: assessment._id,
      questionText: q.questionText,
      options: q.options,
      points: q.points || 1,
      difficulty: q.difficulty || 'medium',
      order: i,
    }));
    await AssessmentQuestion.insertMany(questionDocs);
  }

  apiResponse(res, 201, true, 'Assessment created', { assessment });
});

module.exports = { getAssessments, getAssessmentById, submitAssessment, getMyResults, createAssessment };
