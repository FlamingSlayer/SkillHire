const Feedback = require('../models/Feedback');
const { FEEDBACK_DECAY_LAMBDA } = require('../config/constants');

/**
 * Calculate feedback score with exponential decay
 * Recent feedback has more influence than older feedback
 * weight = e^(-λ × daysSinceJob)
 * 
 * λ = 0.005 (default)
 * - 0 days → weight = 1.00 (100%)
 * - 30 days → weight = 0.86 (86%)
 * - 90 days → weight = 0.64 (64%)
 * - 180 days → weight = 0.41 (41%)
 * - 365 days → weight = 0.16 (16%)
 */
const calculateDecayedFeedback = async (workerId) => {
  try {
    const feedbacks = await Feedback.find({
      toUserId: workerId,
      type: 'employer-to-worker',
      isRevealed: true,
    }).sort({ createdAt: -1 });

    if (feedbacks.length === 0) return 50; // Neutral score for new workers

    const now = new Date();
    let weightedSum = 0;
    let totalWeight = 0;

    feedbacks.forEach((fb) => {
      const daysSince = (now - new Date(fb.createdAt)) / (1000 * 60 * 60 * 24);
      const weight = Math.exp(-FEEDBACK_DECAY_LAMBDA * daysSince);
      
      // Convert 1-5 rating to 0-100 scale
      const score = ((fb.overallRating - 1) / 4) * 100;
      
      weightedSum += score * weight;
      totalWeight += weight;
    });

    return totalWeight > 0 ? weightedSum / totalWeight : 50;
  } catch (error) {
    console.error('Error calculating decayed feedback:', error);
    return 50;
  }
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
    const daysSince = (now - new Date(fb.createdAt)) / (1000 * 60 * 60 * 24);
    const weight = Math.exp(-FEEDBACK_DECAY_LAMBDA * daysSince);
    return {
      feedback: fb,
      daysSince: Math.round(daysSince),
      weight: Math.round(weight * 100) / 100,
    };
  });
};

module.exports = { calculateDecayedFeedback, getFeedbackBreakdown };
