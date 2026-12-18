const Job = require('../models/Job');
const WorkerSkill = require('../models/WorkerSkill');
const WorkerProfile = require('../models/WorkerProfile');
const Application = require('../models/Application');
const Feedback = require('../models/Feedback');
const { calculateMatchScore } = require('./matching.service');

/**
 * Get smart job recommendations for a worker
 * Goes beyond simple matching by analyzing patterns and preferences
 */
const getSmartRecommendations = async (workerId, limit = 10) => {
  try {
    const workerProfile = await WorkerProfile.findOne({ userId: workerId });
    const workerSkills = await WorkerSkill.find({ workerId }).populate('skillId');

    if (!workerProfile || workerSkills.length === 0) {
      return [];
    }

    // Get worker's past successful jobs for pattern analysis
    const pastApplications = await Application.find({
      workerId,
      status: 'selected',
    }).populate('jobId');

    // Determine preferred categories from past work
    const categoryFrequency = {};
    pastApplications.forEach((app) => {
      if (app.jobId?.category) {
        categoryFrequency[app.jobId.category] = (categoryFrequency[app.jobId.category] || 0) + 1;
      }
    });

    // Get open jobs the worker hasn't applied to
    const appliedJobIds = await Application.find({ workerId }).distinct('jobId');

    const openJobs = await Job.find({
      status: 'open',
      visibility: 'public',
      _id: { $nin: appliedJobIds },
    })
      .populate('requiredSkills.skillId')
      .populate('employerId', 'name')
      .sort({ createdAt: -1 })
      .limit(50);

    // Calculate scores with preference boosts
    const recommendations = [];
    for (const job of openJobs) {
      const matchResult = await calculateMatchScore(workerId, job);

      // Add preference boost for familiar categories
      let preferenceBoost = 0;
      if (categoryFrequency[job.category]) {
        preferenceBoost = Math.min(10, categoryFrequency[job.category] * 3);
      }

      // Add work type preference boost
      if (job.workType === workerProfile.preferredWorkType) {
        preferenceBoost += 5;
      }

      const finalScore = matchResult.totalScore + preferenceBoost;
      const reasons = [];

      // Generate "Why recommended" reasons
      if (matchResult.breakdown.skillMatch > 60) {
        reasons.push('Strong skill match');
      }
      if (matchResult.breakdown.skillVerification > 50) {
        reasons.push('Your skills are verified');
      }
      if (categoryFrequency[job.category]) {
        reasons.push(`You\'ve done ${categoryFrequency[job.category]} similar jobs`);
      }
      if (job.workType === workerProfile.preferredWorkType) {
        reasons.push(`Matches your ${job.workType} preference`);
      }
      if (matchResult.totalRequiredSkills > 0 && matchResult.matchedSkillCount === matchResult.totalRequiredSkills) {
        reasons.push('You have all required skills');
      }
      if (job.budget > 5000) {
        reasons.push('High-value opportunity');
      }

      if (finalScore > 10) {
        recommendations.push({
          job,
          score: Math.round(finalScore * 100) / 100,
          matchBreakdown: matchResult.breakdown,
          matchedSkills: matchResult.matchedSkillCount,
          totalSkills: matchResult.totalRequiredSkills,
          reasons: reasons.length > 0 ? reasons : ['Matches your skill profile'],
        });
      }
    }

    // Sort by final score descending
    recommendations.sort((a, b) => b.score - a.score);
    return recommendations.slice(0, limit);
  } catch (error) {
    console.error('Error generating recommendations:', error);
    return [];
  }
};

module.exports = { getSmartRecommendations };
