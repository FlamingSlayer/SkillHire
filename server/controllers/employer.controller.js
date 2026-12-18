const EmployerProfile = require('../models/EmployerProfile');
const User = require('../models/User');
const Job = require('../models/Job');
const { createNotification } = require('../services/notification.service');
const { asyncHandler, apiResponse, sanitizeHttpUrl } = require('../utils/helpers');

const getMyProfile = asyncHandler(async (req, res) => {
  const profile = await EmployerProfile.findOne({ userId: req.user._id });
  const jobsPosted = await Job.countDocuments({ employerId: req.user._id });
  const jobsCompleted = await Job.countDocuments({ employerId: req.user._id, status: 'completed' });

  apiResponse(res, 200, true, 'Profile retrieved', {
    user: req.user,
    profile,
    stats: { jobsPosted, jobsCompleted },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { companyName, description, industry, website, companySize, name, location } = req.body;

  const cleanWebsite = website !== undefined ? sanitizeHttpUrl(website) : undefined;
  if (cleanWebsite === null) {
    return apiResponse(res, 400, false, 'Company website must be a valid http:// or https:// URL');
  }

  if (name !== undefined || location !== undefined) {
    await User.findByIdAndUpdate(req.user._id, {
      ...(name !== undefined && { name }),
      ...(location !== undefined && { location }),
    });
  }

  const profile = await EmployerProfile.findOneAndUpdate(
    { userId: req.user._id },
    {
      ...(companyName !== undefined && { companyName }),
      ...(description !== undefined && { description }),
      ...(industry !== undefined && { industry }),
      ...(cleanWebsite !== undefined && { website: cleanWebsite }),
      ...(companySize !== undefined && { companySize }),
    },
    { returnDocument: 'after', runValidators: true, upsert: true }
  );

  const user = await User.findById(req.user._id);
  apiResponse(res, 200, true, 'Profile updated', { user, profile });
});

const getEmployerById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user || user.role !== 'employer') {
    return apiResponse(res, 404, false, 'Employer not found');
  }

  const Feedback = require('../models/Feedback');
  const [profile, jobsPosted, jobsCompleted, openJobs, feedbacks] = await Promise.all([
    EmployerProfile.findOne({ userId: req.params.id }).select('-walletBalance -escrowHeld'),
    Job.countDocuments({ employerId: req.params.id }),
    Job.countDocuments({ employerId: req.params.id, status: 'completed' }),
    Job.find({ employerId: req.params.id, status: 'open' })
      .populate('requiredSkills.skillId', 'name')
      .select('title budget duration category workType location requiredSkills createdAt')
      .sort({ createdAt: -1 })
      .limit(10),
    Feedback.find({ toUserId: req.params.id, isRevealed: true })
      .populate('fromUserId', 'name avatar')
      .populate('jobId', 'title')
      .sort({ createdAt: -1 })
      .limit(10),
  ]);

  const avgRating = feedbacks.length
    ? Number((feedbacks.reduce((sum, f) => sum + (f.overallRating || 0), 0) / feedbacks.length).toFixed(1))
    : null;

  apiResponse(res, 200, true, 'Employer profile retrieved', {
    user: {
      _id: user._id,
      name: user.name,
      avatar: user.avatar,
      location: user.location,
      isVerified: user.isVerified,
      createdAt: user.createdAt,
    },
    profile,
    stats: {
      jobsPosted,
      jobsCompleted,
      openJobsCount: openJobs.length,
      completionRate: jobsPosted > 0 ? Math.round((jobsCompleted / jobsPosted) * 100) : 0,
      avgRating,
      reviewCount: feedbacks.length,
    },
    openJobs,
    reviews: feedbacks,
  });
});

// Employer invites a specialist directly to apply for one of their open jobs
const inviteWorkerToJob = asyncHandler(async (req, res) => {
  const { workerId, jobId, note } = req.body;
  if (!workerId || !jobId) {
    return apiResponse(res, 400, false, 'workerId and jobId are required');
  }

  const [worker, job] = await Promise.all([
    User.findOne({ _id: workerId, role: 'worker', isActive: true }).select('name'),
    Job.findOne({ _id: jobId, employerId: req.user._id, status: 'open' }).select('title budget'),
  ]);

  if (!worker) return apiResponse(res, 404, false, 'Worker not found');
  if (!job) return apiResponse(res, 404, false, 'Open job owned by you not found');

  const safeNote = typeof note === 'string' && note.trim() ? ` — "${note.trim().slice(0, 160)}"` : '';
  await createNotification(
    workerId,
    'job-invitation',
    'Direct Job Invitation',
    `${req.user.name} invited you to apply for "${job.title}" (₹${Number(job.budget || 0).toLocaleString()})${safeNote}`,
    'job',
    job._id
  );

  apiResponse(res, 201, true, `Invitation sent to ${worker.name} for "${job.title}"`, {
    workerId,
    jobId: job._id,
  });
});

module.exports = { getMyProfile, updateProfile, getEmployerById, inviteWorkerToJob };
