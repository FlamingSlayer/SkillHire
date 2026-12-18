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

// Natural-language talent search ("React + Node dev with verified JS badge, remote")
const naturalLanguageSearch = asyncHandler(async (req, res) => {
  const { prompt = '' } = req.body;
  const text = String(prompt || '').trim();
  if (!text) return apiResponse(res, 400, false, 'Search prompt is required');

  const Skill = require('../models/Skill');
  const User = require('../models/User');
  const WorkerProfile = require('../models/WorkerProfile');
  const WorkerSkill = require('../models/WorkerSkill');

  const lower = text.toLowerCase();
  const workType = lower.includes('onsite') ? 'onsite' : lower.includes('hybrid') ? 'hybrid' : lower.includes('remote') ? 'remote' : '';
  const requireVerified = lower.includes('verified') || lower.includes('badge') || lower.includes('certified');

  const allSkills = await Skill.find({ isActive: true }).select('name');
  const matchedSkillDocs = allSkills.filter((s) => s.name && lower.includes(s.name.toLowerCase()));
  const matchedSkillIds = matchedSkillDocs.map((s) => s._id);

  const syntheticJob = {
    requiredSkills: matchedSkillIds.map((id) => ({ skillId: id, level: 'intermediate' })),
    workType: workType || 'remote',
  };

  const ranked = await getRankedWorkersForJob(syntheticJob);
  const workerIds = ranked.map((r) => r.workerId);
  const [users, profiles, skills] = await Promise.all([
    User.find({ _id: { $in: workerIds }, isActive: true }).select('name avatar location isVerified'),
    WorkerProfile.find({ userId: { $in: workerIds } }),
    WorkerSkill.find({ workerId: { $in: workerIds } }).populate('skillId', 'name'),
  ]);

  const userMap = new Map(users.map((u) => [String(u._id), u]));
  const profileMap = new Map(profiles.map((p) => [String(p.userId), p]));
  const skillMap = new Map();
  skills.forEach((ws) => {
    const k = String(ws.workerId);
    if (!skillMap.has(k)) skillMap.set(k, []);
    skillMap.get(k).push(ws);
  });

  const workers = ranked
    .map((rw) => {
      const k = String(rw.workerId);
      const user = userMap.get(k);
      if (!user) return null;
      const wsList = skillMap.get(k) || [];
      if (requireVerified && !wsList.some((w) => w.verificationStatus && w.verificationStatus !== 'unverified')) {
        return null;
      }
      return {
        ...rw,
        user,
        profile: profileMap.get(k) || null,
        skills: wsList,
      };
    })
    .filter(Boolean)
    .slice(0, 20);

  apiResponse(res, 200, true, 'Talent search completed', {
    parsedFilters: {
      skills: matchedSkillDocs.map((s) => s.name),
      workType: workType || 'any',
      requireVerified,
    },
    workers,
  });
});

module.exports = { getRecommendedWorkers, getMatchBreakdown, naturalLanguageSearch };
