const Job = require('../models/Job');
const { asyncHandler, apiResponse } = require('../utils/helpers');
const { getRankedWorkersForJob, calculateMatchScore } = require('../services/matching.service');
const { getFeedbackBreakdown } = require('../services/feedbackDecay.service');

// Get recommended workers for a job
const getRecommendedWorkers = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.jobId).populate('requiredSkills.skillId');
  if (!job) return apiResponse(res, 404, false, 'Job not found');
  if (job.employerId.toString() !== req.user._id.toString()) {
    return apiResponse(res, 403, false, 'Not authorized');
  }

  const User = require('../models/User');
  const WorkerProfile = require('../models/WorkerProfile');
  const WorkerSkill = require('../models/WorkerSkill');

  const rankedWorkers = await getRankedWorkersForJob(job);
  const workerIds = rankedWorkers.map((rw) => rw.workerId);

  const [users, profiles, allSkills] = await Promise.all([
    User.find({ _id: { $in: workerIds }, isActive: true }).select('name avatar location isActive'),
    WorkerProfile.find({ userId: { $in: workerIds } }),
    WorkerSkill.find({ workerId: { $in: workerIds } }).populate('skillId'),
  ]);

  const userMap = new Map(users.map((u) => [u._id.toString(), u]));
  const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));
  const skillMap = new Map();
  allSkills.forEach((ws) => {
    const key = ws.workerId.toString();
    if (!skillMap.has(key)) skillMap.set(key, []);
    skillMap.get(key).push(ws);
  });

  const enriched = rankedWorkers
    .map((rw) => {
      const key = rw.workerId.toString();
      const user = userMap.get(key);
      if (!user) return null;
      return {
        ...rw,
        user,
        profile: profileMap.get(key) || null,
        skills: skillMap.get(key) || [],
      };
    })
    .filter(Boolean);

  apiResponse(res, 200, true, 'Recommended workers retrieved', { workers: enriched });
});

// Get match score breakdown
const getMatchBreakdown = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.jobId).populate('requiredSkills.skillId');
  if (!job) return apiResponse(res, 404, false, 'Job not found');

  const matchInfo = await calculateMatchScore(req.params.workerId, job);
  const feedbackBreakdown = await getFeedbackBreakdown(req.params.workerId);

  apiResponse(res, 200, true, 'Match breakdown retrieved', { matchInfo, feedbackBreakdown });
});

module.exports = { getRecommendedWorkers, getMatchBreakdown };
