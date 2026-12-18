const Feedback = require('../models/Feedback');
const Job = require('../models/Job');
const Application = require('../models/Application');
const JobAssignment = require('../models/JobAssignment');
const WorkerProfile = require('../models/WorkerProfile');
const EmployerProfile = require('../models/EmployerProfile');
const WorkerSkill = require('../models/WorkerSkill');
const { asyncHandler, apiResponse } = require('../utils/helpers');

// Worker analytics
const getWorkerAnalytics = asyncHandler(async (req, res) => {
  const workerId = req.user._id;

  // Rating history (feedback over time)
  const feedbacks = await Feedback.find({ toUserId: workerId, type: 'employer-to-worker' })
    .populate('jobId', 'title budget')
    .sort({ createdAt: 1 });

  const ratingHistory = feedbacks.map((fb) => ({
    date: fb.createdAt,
    rating: fb.overallRating,
    jobTitle: fb.jobId?.title || 'Unknown',
    technical: fb.technicalSkill,
    quality: fb.qualityOfWork,
    communication: fb.communication,
    timeliness: fb.timeliness,
  }));

  // Jobs completed per month
  const assignments = await JobAssignment.find({ workerId, status: 'completed' })
    .populate('jobId', 'title budget category');

  const monthlyJobs = {};
  const monthlyEarnings = {};
  const categoryBreakdown = {};

  assignments.forEach((a) => {
    const month = new Date(a.completedAt || a.updatedAt).toISOString().slice(0, 7);
    monthlyJobs[month] = (monthlyJobs[month] || 0) + 1;
    monthlyEarnings[month] = (monthlyEarnings[month] || 0) + (a.jobId?.budget || 0);

    const cat = a.jobId?.category || 'Other';
    categoryBreakdown[cat] = (categoryBreakdown[cat] || 0) + 1;
  });

  // Skill growth (verification progression)
  const skills = await WorkerSkill.find({ workerId }).populate('skillId', 'name category');
  const skillGrowth = skills.map((s) => ({
    name: s.skillId?.name || 'Unknown',
    category: s.skillId?.category || 'Other',
    level: s.proficiencyLevel,
    verified: s.verificationStatus !== 'unverified',
    verificationStatus: s.verificationStatus,
    score: s.assessmentScore,
  }));

  // Profile metrics
  const profile = await WorkerProfile.findOne({ userId: workerId });

  // Application stats
  const totalApplications = await Application.countDocuments({ workerId });
  const selectedApplications = await Application.countDocuments({ workerId, status: 'selected' });
  const rejectedApplications = await Application.countDocuments({ workerId, status: 'rejected' });

  apiResponse(res, 200, true, 'Worker analytics retrieved', {
    ratingHistory,
    monthlyJobs: Object.entries(monthlyJobs).map(([month, count]) => ({ month, count })),
    monthlyEarnings: Object.entries(monthlyEarnings).map(([month, amount]) => ({ month, amount })),
    categoryBreakdown: Object.entries(categoryBreakdown).map(([category, count]) => ({ category, count })),
    skillGrowth,
    applicationStats: {
      total: totalApplications,
      selected: selectedApplications,
      rejected: rejectedApplications,
      successRate: totalApplications > 0 ? Math.round((selectedApplications / totalApplications) * 100) : 0,
    },
    profileMetrics: {
      overallRating: profile?.overallRating || 0,
      totalJobsCompleted: profile?.totalJobsCompleted || 0,
      reliabilityScore: profile?.reliabilityScore || 0,
      completionRate: profile?.completionRate || 0,
      onTimeRate: profile?.onTimeRate || 0,
    },
  });
});

// Employer analytics
const getEmployerAnalytics = asyncHandler(async (req, res) => {
  const employerId = req.user._id;

  // Jobs posted over time
  const jobs = await Job.find({ employerId }).sort({ createdAt: 1 });

  const monthlyJobsPosted = {};
  const monthlySpending = {};
  const statusBreakdown = {};

  jobs.forEach((job) => {
    const month = new Date(job.createdAt).toISOString().slice(0, 7);
    monthlyJobsPosted[month] = (monthlyJobsPosted[month] || 0) + 1;
    if (job.status === 'completed') {
      monthlySpending[month] = (monthlySpending[month] || 0) + job.budget;
    }
    statusBreakdown[job.status] = (statusBreakdown[job.status] || 0) + 1;
  });

  // Hiring funnel
  const jobIds = jobs.map((j) => j._id);
  const totalApplicationsReceived = await Application.countDocuments({ jobId: { $in: jobIds } });
  const shortlisted = await Application.countDocuments({ jobId: { $in: jobIds }, status: 'shortlisted' });
  const selected = await Application.countDocuments({ jobId: { $in: jobIds }, status: 'selected' });

  // Feedback given
  const feedbacksGiven = await Feedback.find({ fromUserId: employerId, type: 'employer-to-worker' });
  const avgRatingGiven = feedbacksGiven.length > 0
    ? Math.round((feedbacksGiven.reduce((s, f) => s + f.overallRating, 0) / feedbacksGiven.length) * 10) / 10
    : 0;

  // Feedback received
  const feedbacksReceived = await Feedback.find({ toUserId: employerId, type: 'worker-to-employer' })
    .populate('jobId', 'title');

  const ratingHistory = feedbacksReceived.map((fb) => ({
    date: fb.createdAt,
    rating: fb.overallRating,
    jobTitle: fb.jobId?.title || 'Unknown',
  }));

  const profile = await EmployerProfile.findOne({ userId: employerId });

  apiResponse(res, 200, true, 'Employer analytics retrieved', {
    monthlyJobsPosted: Object.entries(monthlyJobsPosted).map(([month, count]) => ({ month, count })),
    monthlySpending: Object.entries(monthlySpending).map(([month, amount]) => ({ month, amount })),
    statusBreakdown: Object.entries(statusBreakdown).map(([status, count]) => ({ status, count })),
    hiringFunnel: {
      applicationsReceived: totalApplicationsReceived,
      shortlisted,
      selected,
      conversionRate: totalApplicationsReceived > 0 ? Math.round((selected / totalApplicationsReceived) * 100) : 0,
    },
    ratingHistory,
    profileMetrics: {
      totalJobsPosted: profile?.totalJobsPosted || 0,
      totalJobsCompleted: profile?.totalJobsCompleted || 0,
      overallRating: profile?.overallRating || 0,
      avgRatingGiven,
    },
  });
});

module.exports = { getWorkerAnalytics, getEmployerAnalytics };
