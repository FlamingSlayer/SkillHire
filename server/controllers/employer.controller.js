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
  const {
    companyName, description, industry, website, companySize, name, location,
    logo, bannerUrl, tagline, foundedYear, headquarters, linkedinUrl, twitterUrl, benefits,
  } = req.body;

  const isSafeAssetUrl = (u) => !u || u.startsWith('/api/uploads/') || sanitizeHttpUrl(u) !== null;
  const cleanWebsite = website !== undefined ? sanitizeHttpUrl(website) : undefined;
  const cleanLinkedin = linkedinUrl !== undefined ? sanitizeHttpUrl(linkedinUrl) : undefined;
  const cleanTwitter = twitterUrl !== undefined ? sanitizeHttpUrl(twitterUrl) : undefined;
  if (cleanWebsite === null || cleanLinkedin === null || cleanTwitter === null) {
    return apiResponse(res, 400, false, 'Company URLs must be valid http:// or https:// links');
  }
  if (!isSafeAssetUrl(logo) || !isSafeAssetUrl(bannerUrl)) {
    return apiResponse(res, 400, false, 'Logo and banner must be valid uploads or http(s) URLs');
  }

  if (name !== undefined || location !== undefined || logo !== undefined) {
    await User.findByIdAndUpdate(req.user._id, {
      ...(name !== undefined && { name }),
      ...(location !== undefined && { location }),
      ...(logo !== undefined && { avatar: logo }),
    });
  }

  const parsedYear = foundedYear ? Number(foundedYear) : null;
  const profile = await EmployerProfile.findOneAndUpdate(
    { userId: req.user._id },
    {
      ...(companyName !== undefined && { companyName }),
      ...(description !== undefined && { description }),
      ...(industry !== undefined && { industry }),
      ...(cleanWebsite !== undefined && { website: cleanWebsite }),
      ...(companySize !== undefined && { companySize }),
      ...(logo !== undefined && { logo }),
      ...(bannerUrl !== undefined && { bannerUrl }),
      ...(tagline !== undefined && { tagline: String(tagline).trim().slice(0, 140) }),
      ...(foundedYear !== undefined && { foundedYear: parsedYear && parsedYear >= 1800 && parsedYear <= 2100 ? parsedYear : null }),
      ...(headquarters !== undefined && { headquarters: String(headquarters).trim().slice(0, 120) }),
      ...(cleanLinkedin !== undefined && { linkedinUrl: cleanLinkedin }),
      ...(cleanTwitter !== undefined && { twitterUrl: cleanTwitter }),
      ...(Array.isArray(benefits) && { benefits: benefits.map((b) => String(b).trim()).filter(Boolean).slice(0, 20) }),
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
  const Escrow = require('../models/Escrow');
  const Dispute = require('../models/Dispute');
  const [profile, jobsPosted, jobsCompleted, openJobs, feedbacks, escrowFundedCount, disputesCount] = await Promise.all([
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
    Escrow.countDocuments({ employerId: req.params.id, status: { $in: ['held', 'released'] } }),
    Dispute.countDocuments({ respondentId: req.params.id }),
  ]);

  const avgRating = feedbacks.length
    ? Number((feedbacks.reduce((sum, f) => sum + (f.overallRating || 0), 0) / feedbacks.length).toFixed(1))
    : null;
  const escrowRate = jobsPosted > 0 ? Math.min(100, Math.round((escrowFundedCount / jobsPosted) * 100)) : 100;
  const disputeRate = jobsPosted > 0 ? Math.round((disputesCount / jobsPosted) * 100) : 0;
  const ratingPoints = avgRating ? (avgRating / 5) * 40 : 28;
  const trustScore = Math.max(0, Math.min(100, Math.round(
    ratingPoints + (escrowRate * 0.35) + ((100 - disputeRate) * 0.25)
  )));
  const trustLabel = trustScore >= 85 ? 'High Trust' : trustScore >= 65 ? 'Verified Employer' : 'Building History';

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
    trustScore: {
      score: trustScore,
      label: trustLabel,
      escrowFundedCount,
      escrowRate,
      disputeRate,
      completedJobs: jobsCompleted,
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
