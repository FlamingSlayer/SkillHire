const Feedback = require('../models/Feedback');
const { FEEDBACK_DECAY_LAMBDA } = require('../config/constants');

const DEFAULT_PRIOR_MEAN = 50;
const DEFAULT_PRIOR_STRENGTH = 1.5; // Bayesian dormancy shrinkage weight m

/**
 * Compute decayed feedback score from an array of feedback documents.
 * Includes optional Bayesian shrinkage so dormant workers drift toward the neutral prior.
 */
const computeDecayedFeedbackFromList = (
  feedbacks,
  {
    applyShrinkage = true,
    priorMean = DEFAULT_PRIOR_MEAN,
    priorStrength = DEFAULT_PRIOR_STRENGTH,
    now = new Date(),
  } = {}
) => {
  if (!feedbacks || feedbacks.length === 0) return DEFAULT_PRIOR_MEAN;

  let weightedSum = 0;
  let totalWeight = 0;

  for (const fb of feedbacks) {
    const daysSince = Math.max(0, (now - new Date(fb.createdAt)) / (1000 * 60 * 60 * 24));
    const weight = Math.exp(-FEEDBACK_DECAY_LAMBDA * daysSince);
    const score = ((fb.overallRating - 1) / 4) * 100;

    weightedSum += score * weight;
    totalWeight += weight;
  }

  if (totalWeight <= 0) return DEFAULT_PRIOR_MEAN;

  if (applyShrinkage) {
    return (weightedSum + priorStrength * priorMean) / (totalWeight + priorStrength);
  }
  return weightedSum / totalWeight;
};

/**
 * Calculate feedback score with exponential decay for a single worker
 */
const calculateDecayedFeedback = async (workerId, options = {}) => {
  try {
    const feedbacks = await Feedback.find({
      toUserId: workerId,
      type: 'employer-to-worker',
      isRevealed: true,
    }).sort({ createdAt: -1 });

    return computeDecayedFeedbackFromList(feedbacks, options);
  } catch (error) {
    console.error('Error calculating decayed feedback:', error);
    return DEFAULT_PRIOR_MEAN;
  }
};

/**
 * Batch-compute decayed feedback scores for multiple workers in a single DB query
 */
const getDecayedFeedbackMap = async (workerIds, options = {}) => {
  const scoreMap = new Map();
  if (!workerIds || workerIds.length === 0) return scoreMap;

  const feedbacks = await Feedback.find({
    toUserId: { $in: workerIds },
    type: 'employer-to-worker',
    isRevealed: true,
  }).sort({ createdAt: -1 });

  const grouped = new Map();
  for (const fb of feedbacks) {
    const key = fb.toUserId.toString();
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(fb);
  }

  const now = new Date();
  for (const wid of workerIds) {
    const key = wid.toString();
    scoreMap.set(key, computeDecayedFeedbackFromList(grouped.get(key) || [], { ...options, now }));
  }

  return scoreMap;
};

/**
 * Get feedback breakdown with decay weights for display
 */
const getFeedbackBreakdown = async (workerId) => {
  const feedbacks = await Feedback.find({
    toUserId: workerId,
    type: 'employer-to-worker',
    isRevealed: true,
  })
    .sort({ createdAt: -1 })
    .populate('fromUserId', 'name avatar')
    .populate('jobId', 'title');

  const now = new Date();
  return feedbacks.map((fb) => {
    const daysSince = Math.max(0, (now - new Date(fb.createdAt)) / (1000 * 60 * 60 * 24));
    const weight = Math.exp(-FEEDBACK_DECAY_LAMBDA * daysSince);
    return {
      feedback: fb,
      daysSince: Math.round(daysSince),
      weight: Math.round(weight * 100) / 100,
    };
  });
};

module.exports = {
  computeDecayedFeedbackFromList,
  calculateDecayedFeedback,
  getDecayedFeedbackMap,
  getFeedbackBreakdown,
};
