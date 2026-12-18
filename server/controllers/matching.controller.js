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

  // Enrich with worker details (filter out suspended/inactive users)
  const enriched = (
    await Promise.all(
      rankedWorkers.map(async (rw) => {
        const user = await User.findById(rw.workerId).select('name avatar location isActive');
        if (!user || !user.isActive) return null;
        const profile = await WorkerProfile.findOne({ userId: rw.workerId });
        const skills = await WorkerSkill.find({ workerId: rw.workerId }).populate('skillId');
        return { ...rw, user, profile, skills };
      })
    )
  ).filter(Boolean);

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
