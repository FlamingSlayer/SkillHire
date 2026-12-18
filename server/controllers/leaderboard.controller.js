const WorkerProfile = require('../models/WorkerProfile');
const User = require('../models/User');
const WorkerSkill = require('../models/WorkerSkill');
const { asyncHandler, apiResponse } = require('../utils/helpers');
const { getSmartRecommendations } = require('../services/recommendation.service');
const { analyzeSkillGaps } = require('../services/skillGap.service');

// Get leaderboard
const getLeaderboard = asyncHandler(async (req, res) => {
  const { category, sortBy, limit } = req.query;
  const lim = parseInt(limit) || 20;

  let sortField = 'overallRating';
  if (sortBy === 'jobs') sortField = 'totalJobsCompleted';
  if (sortBy === 'reliability') sortField = 'reliabilityScore';

  const profiles = await WorkerProfile.find({
    [sortField]: { $gt: 0 },
  })
    .populate('userId', 'name avatar location isActive')
    .sort({ [sortField]: -1 })
    .limit(50);

  // Filter out inactive users
  let filtered = profiles.filter((p) => p.userId?.isActive);

  // If category filter, get workers with skills in that category
  if (category) {
    const workerIdsWithSkill = await WorkerSkill.find({})
      .populate({
        path: 'skillId',
        match: { category },
      })
      .then((skills) =>
        skills
          .filter((s) => s.skillId)
          .map((s) => s.workerId.toString())
      );

    const uniqueWorkerIds = [...new Set(workerIdsWithSkill)];
    filtered = filtered.filter((p) =>
      uniqueWorkerIds.includes(p.userId._id.toString())
    );
  }

  // Get top skills for each worker
  const leaderboard = await Promise.all(
    filtered.slice(0, lim).map(async (profile, index) => {
      const skills = await WorkerSkill.find({ workerId: profile.userId._id })
        .populate('skillId', 'name category')
        .sort({ assessmentScore: -1 })
        .limit(5);

      return {
        rank: index + 1,
        user: {
          _id: profile.userId._id,
          name: profile.userId.name,
          avatar: profile.userId.avatar,
          location: profile.userId.location,
        },
        metrics: {
          overallRating: profile.overallRating,
          totalJobsCompleted: profile.totalJobsCompleted,
          reliabilityScore: profile.reliabilityScore,
          completionRate: profile.completionRate,
          onTimeRate: profile.onTimeRate,
          technicalScore: profile.technicalScore,
          qualityScore: profile.qualityScore,
        },
        topSkills: skills.map((s) => ({
          name: s.skillId?.name || 'Unknown',
          category: s.skillId?.category || 'Other',
          level: s.proficiencyLevel,
          verified: s.verificationStatus !== 'unverified',
        })),
      };
    })
  );

  apiResponse(res, 200, true, 'Leaderboard retrieved', { leaderboard });
});

// Get smart recommendations for worker
const getRecommendations = asyncHandler(async (req, res) => {
  const recommendations = await getSmartRecommendations(req.user._id, parseInt(req.query.limit) || 10);
  apiResponse(res, 200, true, 'Recommendations retrieved', { recommendations });
});

// Get skill gap analysis for worker
const getSkillGapAnalysis = asyncHandler(async (req, res) => {
  const analysis = await analyzeSkillGaps(req.user._id);
  apiResponse(res, 200, true, 'Skill gap analysis retrieved', { analysis });
});

module.exports = { getLeaderboard, getRecommendations, getSkillGapAnalysis };
