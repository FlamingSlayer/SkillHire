const User = require('../models/User');
const Job = require('../models/Job');
const Application = require('../models/Application');
const Feedback = require('../models/Feedback');
const Skill = require('../models/Skill');
const Report = require('../models/Report');
const WorkerProfile = require('../models/WorkerProfile');
const EmployerProfile = require('../models/EmployerProfile');
const { asyncHandler, apiResponse, paginate, escapeRegex } = require('../utils/helpers');
const { REPORT_STATUS } = require('../config/constants');
const { updateWorkerReputation, updateEmployerReputation } = require('../services/reputation.service');
const { refundEscrow } = require('../services/escrow.service');

// Platform statistics
const getStats = asyncHandler(async (req, res) => {
  const [totalUsers, totalWorkers, totalEmployers, activeJobs, completedJobs, totalApplications, totalFeedback, pendingReports] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'worker' }),
    User.countDocuments({ role: 'employer' }),
    Job.countDocuments({ status: 'open' }),
    Job.countDocuments({ status: 'completed' }),
    Application.countDocuments(),
    Feedback.countDocuments(),
    Report.countDocuments({ status: 'pending' }),
  ]);

  // Average worker rating
  const ratingAgg = await WorkerProfile.aggregate([
    { $match: { overallRating: { $gt: 0 } } },
    { $group: { _id: null, avgRating: { $avg: '$overallRating' } } },
  ]);
  const averageRating = ratingAgg[0]?.avgRating?.toFixed(1) || '0.0';

  apiResponse(res, 200, true, 'Stats retrieved', {
    totalUsers, totalWorkers, totalEmployers,
    activeJobs, completedJobs, totalApplications,
    totalFeedback, pendingReports, averageRating,
  });
});

// User management
const getUsers = asyncHandler(async (req, res) => {
  const { role, search, status, page, limit } = req.query;
  const { skip, limit: lim } = paginate(page, limit);

  let query = {};
  if (role) query.role = role;
  if (status === 'active') query.isActive = true;
  if (status === 'suspended') query.isActive = false;
  if (search && typeof search === 'string') {
    const safeSearch = escapeRegex(search);
    if (safeSearch) {
      query.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { email: { $regex: safeSearch, $options: 'i' } },
      ];
    }
  }

  const users = await User.find(query).sort({ createdAt: -1 }).skip(skip).limit(lim);
  const total = await User.countDocuments(query);

  apiResponse(res, 200, true, 'Users retrieved', {
    users,
    pagination: { page: parseInt(page) || 1, limit: lim, total, pages: Math.ceil(total / lim) },
  });
});

// Suspend user
const suspendUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user._id.toString()) {
    return apiResponse(res, 400, false, 'You cannot suspend your own administrator account');
  }
  const user = await User.findByIdAndUpdate(req.params.id, { isActive: false }, { returnDocument: 'after' });
  if (!user) return apiResponse(res, 404, false, 'User not found');
  const { logAdminAction } = require('../services/audit.service');
  await logAdminAction({
    adminId: req.user._id,
    action: 'user.suspend',
    targetType: 'user',
    targetId: user._id,
    details: `Suspended user ${user.email}`,
  });
  apiResponse(res, 200, true, 'User suspended', { user });
});

// Activate user
const activateUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { isActive: true }, { returnDocument: 'after' });
  if (!user) return apiResponse(res, 404, false, 'User not found');
  const { logAdminAction } = require('../services/audit.service');
  await logAdminAction({
    adminId: req.user._id,
    action: 'user.activate',
    targetType: 'user',
    targetId: user._id,
    details: `Activated user ${user.email}`,
  });
  apiResponse(res, 200, true, 'User activated', { user });
});

// Get reports
const getReports = asyncHandler(async (req, res) => {
  const { status, page, limit } = req.query;
  const { skip, limit: lim } = paginate(page, limit);

  let query = {};
  if (status) query.status = status;

  const reports = await Report.find(query)
    .populate('reportedBy', 'name email')
    .populate('reportedUser', 'name email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(lim);

  const total = await Report.countDocuments(query);

  apiResponse(res, 200, true, 'Reports retrieved', {
    reports,
    pagination: { page: parseInt(page) || 1, limit: lim, total, pages: Math.ceil(total / lim) },
  });
});

// Handle report
const handleReport = asyncHandler(async (req, res) => {
  const { status, adminNotes } = req.body;
  if (!Object.values(REPORT_STATUS).includes(status)) {
    return apiResponse(res, 400, false, 'Invalid report status');
  }
  const report = await Report.findByIdAndUpdate(
    req.params.id,
    { status, adminNotes: typeof adminNotes === 'string' ? adminNotes : '', resolvedBy: req.user._id, resolvedAt: new Date() },
    { returnDocument: 'after' }
  );
  if (!report) return apiResponse(res, 404, false, 'Report not found');
  const { logAdminAction } = require('../services/audit.service');
  await logAdminAction({
    adminId: req.user._id,
    action: 'report.update',
    targetType: 'report',
    targetId: report._id,
    details: `Updated report status to ${status}`,
  });
  apiResponse(res, 200, true, 'Report updated', { report });
});

// Delete feedback and recalculate affected reputation
const deleteFeedback = asyncHandler(async (req, res) => {
  const feedback = await Feedback.findByIdAndDelete(req.params.id);
  if (!feedback) return apiResponse(res, 404, false, 'Feedback not found');

  if (feedback.type === 'employer-to-worker') {
    await updateWorkerReputation(feedback.toUserId);
  } else if (feedback.type === 'worker-to-employer') {
    await updateEmployerReputation(feedback.toUserId);
  }

  const { logAdminAction } = require('../services/audit.service');
  await logAdminAction({
    adminId: req.user._id,
    action: 'feedback.delete',
    targetType: 'feedback',
    targetId: req.params.id,
    details: `Removed feedback (${feedback.type})`,
  });

  apiResponse(res, 200, true, 'Feedback removed');
});

// Admin: Cancel/delete job and refund any held escrow
const deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) return apiResponse(res, 404, false, 'Job not found');
  if (job.status === 'completed') {
    return apiResponse(res, 400, false, 'Completed jobs cannot be cancelled');
  }

  job.status = 'cancelled';
  await job.save();

  try {
    await refundEscrow(job._id, 'Job cancelled by platform administrator');
  } catch (escrowErr) {
    console.warn('Admin job cancel escrow refund note:', escrowErr.message);
  }

  const { logAdminAction } = require('../services/audit.service');
  await logAdminAction({
    adminId: req.user._id,
    action: 'job.cancel',
    targetType: 'job',
    targetId: job._id,
    details: `Cancelled job "${job.title}"`,
  });

  apiResponse(res, 200, true, 'Job cancelled by admin', { job });
});

// Get all jobs (admin)
const getAllJobs = asyncHandler(async (req, res) => {
  const { status, search, page, limit } = req.query;
  const { skip, limit: lim } = paginate(page, limit);

  let query = {};
  if (status) query.status = status;
  if (search && typeof search === 'string') {
    const safeSearch = escapeRegex(search);
    if (safeSearch) query.title = { $regex: safeSearch, $options: 'i' };
  }

  const jobs = await Job.find(query)
    .populate('employerId', 'name')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(lim);

  const total = await Job.countDocuments(query);

  apiResponse(res, 200, true, 'Jobs retrieved', {
    jobs,
    pagination: { page: parseInt(page) || 1, limit: lim, total, pages: Math.ceil(total / lim) },
  });
});

// Admin audit log
const getAuditLogs = asyncHandler(async (req, res) => {
  const AdminAuditLog = require('../models/AdminAuditLog');
  const { page, limit } = req.query;
  const { skip, limit: lim } = paginate(page, limit || 30);
  const [logs, total] = await Promise.all([
    AdminAuditLog.find()
      .populate('adminId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(lim),
    AdminAuditLog.countDocuments(),
  ]);
  apiResponse(res, 200, true, 'Audit logs retrieved', {
    logs,
    pagination: { page: parseInt(page) || 1, limit: lim, total, pages: Math.ceil(total / lim) },
  });
});

// Admin provider readiness checklist (booleans only, never leaks secrets)
const getSystemStatus = asyncHandler(async (req, res) => {
  const { isEmailConfigured } = require('../services/email.service');
  apiResponse(res, 200, true, 'System status retrieved', {
    environment: process.env.NODE_ENV || 'development',
    providers: {
      mongodbUri: Boolean(process.env.MONGODB_URI),
      smtp: isEmailConfigured(),
      razorpay: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
      razorpayWebhook: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
      judge0: Boolean(process.env.JUDGE0_API_KEY && process.env.JUDGE0_API_URL),
      googleOAuth: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
      githubOAuth: Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET),
      uploads: true,
    },
  });
});

module.exports = {
  getStats, getUsers, suspendUser, activateUser,
  getReports, handleReport, deleteFeedback, getAllJobs, deleteJob,
  getAuditLogs, getSystemStatus,
};
