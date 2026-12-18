const WorkerSkill = require('../models/WorkerSkill');
const WorkerProfile = require('../models/WorkerProfile');
const Feedback = require('../models/Feedback');
const { MATCHING_WEIGHTS, FEEDBACK_DECAY_LAMBDA } = require('../config/constants');
const { calculateDecayedFeedback } = require('./feedbackDecay.service');

/**
 * Calculate match score between a worker and a job
 * Formula: 0.40 × SkillMatch + 0.20 × SkillVerification + 0.20 × FeedbackScore + 0.10 × Reliability + 0.10 × Availability
 */
const calculateMatchScore = async (workerId, job) => {
  try {
    const workerSkills = await WorkerSkill.find({ workerId }).populate('skillId');
    const workerProfile = await WorkerProfile.findOne({ userId: workerId });

    if (!workerProfile) return { totalScore: 0, breakdown: {} };

    // 1. Skill Match (0-100)
    const getSkillIdStr = (skillRef) => {
      if (!skillRef) return null;
      return (skillRef._id || skillRef).toString();
    };

    const requiredSkillIds = (job.requiredSkills || [])
      .map((s) => getSkillIdStr(s.skillId))
      .filter(Boolean);

    const matchedSkills = workerSkills.filter((ws) => {
      const wsId = getSkillIdStr(ws.skillId);
      return wsId && requiredSkillIds.includes(wsId);
    });

    let skillMatchScore = 0;
    if (requiredSkillIds.length > 0) {
      // Check both skill presence and level match
      let levelScore = 0;
      const levelValues = { beginner: 25, intermediate: 50, advanced: 75, expert: 100 };

      matchedSkills.forEach((ws) => {
        const wsId = getSkillIdStr(ws.skillId);
        const requiredSkill = (job.requiredSkills || []).find(
          (rs) => getSkillIdStr(rs.skillId) === wsId
        );
        const workerLevel = levelValues[ws.proficiencyLevel] || 25;
        const requiredLevel = levelValues[requiredSkill?.level] || 50;
        levelScore += Math.min(100, (workerLevel / requiredLevel) * 100);
      });

      skillMatchScore = (levelScore / requiredSkillIds.length);
    }

    // 2. Skill Verification (0-100)
    let verificationScore = 0;
    if (matchedSkills.length > 0) {
      const verifiedSkills = matchedSkills.filter(
        (ws) => ws.verificationStatus !== 'unverified'
      );
      verificationScore = (verifiedSkills.length / matchedSkills.length) * 100;
    }

    // 3. Feedback Score with decay (0-100, neutral 50 for newcomers)
    const feedbackScore = await calculateDecayedFeedback(workerId);

    // 4. Reliability (0-100) — Newcomers with 0 jobs start with neutral 80% probation baseline instead of 0%
    const isNewcomer = (workerProfile.totalJobsAccepted || 0) === 0;
    const reliability = isNewcomer ? 80 : (workerProfile.reliabilityScore || 0);

    // 5. Availability (0 or 100)
    const availability = workerProfile.availability === 'available' ? 100 : 0;

    // 6. Rising Talent Boost: Newcomers who proved competence via Level 2/3 Assessments or GitHub get a +5% Cold-Start boost
    let risingTalentBoost = 0;
    if (isNewcomer && verificationScore >= 50) {
      risingTalentBoost = 5;
    }

    // Calculate final weighted score
    const rawScore =
      MATCHING_WEIGHTS.SKILL_MATCH * skillMatchScore +
      MATCHING_WEIGHTS.SKILL_VERIFICATION * verificationScore +
      MATCHING_WEIGHTS.FEEDBACK_SCORE * feedbackScore +
      MATCHING_WEIGHTS.RELIABILITY * reliability +
      MATCHING_WEIGHTS.AVAILABILITY * availability +
      risingTalentBoost;

    const totalScore = Math.min(100, rawScore);

    return {
      totalScore: Math.round(totalScore * 100) / 100,
      breakdown: {
        skillMatch: Math.round(skillMatchScore * 100) / 100,
        skillVerification: Math.round(verificationScore * 100) / 100,
        feedbackScore: Math.round(feedbackScore * 100) / 100,
        reliability: Math.round(reliability * 100) / 100,
        availability,
      },
      matchedSkillCount: matchedSkills.length,
      totalRequiredSkills: requiredSkillIds.length,
    };
  } catch (error) {
    console.error('Error calculating match score:', error);
    return { totalScore: 0, breakdown: {} };
  }
};

/**
 * Get ranked workers for a specific job
 */
const getRankedWorkersForJob = async (job, limit = 20) => {
  // Get all active workers with matching skills
  const requiredSkillIds = (job.requiredSkills || [])
    .map((s) => s.skillId?._id || s.skillId)
    .filter(Boolean);
  
  // Find workers who have at least one matching skill
  const workerSkills = await WorkerSkill.find({
    skillId: { $in: requiredSkillIds },
  }).distinct('workerId');

  const results = [];
  for (const workerId of workerSkills) {
    const score = await calculateMatchScore(workerId, job);
    if (score.totalScore > 0) {
      results.push({ workerId, ...score });
    }
  }

  // Sort by total score descending
  results.sort((a, b) => b.totalScore - a.totalScore);
  return results.slice(0, limit);
};

/**
 * Get recommended jobs for a worker
 */
const getRecommendedJobsForWorker = async (workerId, jobs) => {
  const results = [];
  for (const job of jobs) {
    const score = await calculateMatchScore(workerId, job);
    if (score.totalScore > 0) {
      results.push({ job, ...score });
    }
  }

  results.sort((a, b) => b.totalScore - a.totalScore);
  return results;
};

module.exports = {
  calculateMatchScore,
  getRankedWorkersForJob,
  getRecommendedJobsForWorker,
};
