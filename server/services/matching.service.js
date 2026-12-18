const WorkerSkill = require('../models/WorkerSkill');
const WorkerProfile = require('../models/WorkerProfile');
const { MATCHING_WEIGHTS } = require('../config/constants');
const { calculateDecayedFeedback, getDecayedFeedbackMap } = require('./feedbackDecay.service');

const CACHE_TTL_MS = 60 * 60 * 1000; // Refresh cached score every hour or on feedback review

const getSkillIdStr = (skillRef) => {
  if (!skillRef) return null;
  return (skillRef._id || skillRef).toString();
};

/**
 * Pure computation helper shared across single-pair and batched matching paths
 */
const computeMatchFromData = (workerProfile, workerSkills, feedbackScore, job) => {
  if (!workerProfile) return { totalScore: 0, breakdown: {} };

  const requiredSkillIds = (job.requiredSkills || [])
    .map((s) => getSkillIdStr(s.skillId))
    .filter(Boolean);

  const matchedSkills = workerSkills.filter((ws) => {
    const wsId = getSkillIdStr(ws.skillId);
    return wsId && requiredSkillIds.includes(wsId);
  });

  let skillMatchScore = 0;
  if (requiredSkillIds.length > 0) {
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

    skillMatchScore = levelScore / requiredSkillIds.length;
  }

  let verificationScore = 0;
  if (matchedSkills.length > 0) {
    const verifiedSkills = matchedSkills.filter(
      (ws) => ws.verificationStatus !== 'unverified'
    );
    verificationScore = (verifiedSkills.length / matchedSkills.length) * 100;
  }

  const isNewcomer = (workerProfile.totalJobsAccepted || 0) === 0;
  const reliability = isNewcomer ? 80 : (workerProfile.reliabilityScore || 0);
  const availability = workerProfile.availability === 'available' ? 100 : 0;

  let risingTalentBoost = 0;
  if (isNewcomer && verificationScore >= 50) {
    risingTalentBoost = 5;
  }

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
};

const getCachedOrFreshFeedbackScore = async (workerId, workerProfile) => {
  if (
    workerProfile?.decayedFeedbackUpdatedAt &&
    Date.now() - new Date(workerProfile.decayedFeedbackUpdatedAt).getTime() < CACHE_TTL_MS &&
    typeof workerProfile.decayedFeedbackScore === 'number'
  ) {
    return workerProfile.decayedFeedbackScore;
  }
  return calculateDecayedFeedback(workerId);
};

/**
 * Calculate match score between a worker and a job
 */
const calculateMatchScore = async (workerId, job) => {
  try {
    const [workerSkills, workerProfile] = await Promise.all([
      WorkerSkill.find({ workerId }).populate('skillId'),
      WorkerProfile.findOne({ userId: workerId }),
    ]);

    if (!workerProfile) return { totalScore: 0, breakdown: {} };
    const feedbackScore = await getCachedOrFreshFeedbackScore(workerId, workerProfile);
    return computeMatchFromData(workerProfile, workerSkills, feedbackScore, job);
  } catch (error) {
    console.error('Error calculating match score:', error);
    return { totalScore: 0, breakdown: {} };
  }
};

/**
 * Get ranked workers for a specific job using batched DB lookups (eliminates N+1 queries)
 */
const getRankedWorkersForJob = async (job, limit = 20) => {
  const requiredSkillIds = (job.requiredSkills || [])
    .map((s) => s.skillId?._id || s.skillId)
    .filter(Boolean);

  const candidateIds = await WorkerSkill.find({
    skillId: { $in: requiredSkillIds },
  }).distinct('workerId');

  if (candidateIds.length === 0) return [];

  const [profiles, allSkills] = await Promise.all([
    WorkerProfile.find({ userId: { $in: candidateIds } }),
    WorkerSkill.find({ workerId: { $in: candidateIds } }).populate('skillId'),
  ]);

  const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));
  const skillMap = new Map();
  for (const ws of allSkills) {
    const key = ws.workerId.toString();
    if (!skillMap.has(key)) skillMap.set(key, []);
    skillMap.get(key).push(ws);
  }

  const nowMs = Date.now();
  const staleIds = candidateIds.filter((wid) => {
    const p = profileMap.get(wid.toString());
    return !p?.decayedFeedbackUpdatedAt || nowMs - new Date(p.decayedFeedbackUpdatedAt).getTime() >= CACHE_TTL_MS;
  });
  const feedbackMap = staleIds.length > 0 ? await getDecayedFeedbackMap(staleIds) : new Map();

  const results = [];
  for (const workerId of candidateIds) {
    const key = workerId.toString();
    const profile = profileMap.get(key);
    if (!profile) continue;

    const fbScore = feedbackMap.has(key)
      ? feedbackMap.get(key)
      : (typeof profile.decayedFeedbackScore === 'number' ? profile.decayedFeedbackScore : 50);

    const score = computeMatchFromData(profile, skillMap.get(key) || [], fbScore, job);
    if (score.totalScore > 0) {
      results.push({ workerId, ...score });
    }
  }

  results.sort((a, b) => b.totalScore - a.totalScore);
  return results.slice(0, limit);
};

/**
 * Get recommended jobs for a worker fetching worker data once (eliminates N+1 queries)
 */
const getRecommendedJobsForWorker = async (workerId, jobs) => {
  if (!jobs || jobs.length === 0) return [];

  const [workerSkills, workerProfile] = await Promise.all([
    WorkerSkill.find({ workerId }).populate('skillId'),
    WorkerProfile.findOne({ userId: workerId }),
  ]);

  if (!workerProfile) return [];
  const feedbackScore = await getCachedOrFreshFeedbackScore(workerId, workerProfile);

  const results = [];
  for (const job of jobs) {
    const score = computeMatchFromData(workerProfile, workerSkills, feedbackScore, job);
    if (score.totalScore > 0) {
      results.push({ job, ...score });
    }
  }

  results.sort((a, b) => b.totalScore - a.totalScore);
  return results;
};

module.exports = {
  calculateMatchScore,
  computeMatchFromData,
  getRankedWorkersForJob,
  getRecommendedJobsForWorker,
};
