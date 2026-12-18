const TimeLog = require('../models/TimeLog');
const Job = require('../models/Job');
const JobAssignment = require('../models/JobAssignment');
const { asyncHandler, apiResponse } = require('../utils/helpers');

const createTimeLog = asyncHandler(async (req, res) => {
  const { jobId, date, hours, description } = req.body;
  const numHours = Number(hours);
  if (!jobId || !date || !Number.isFinite(numHours) || numHours < 0.25 || numHours > 24 || !String(description || '').trim()) {
    return apiResponse(res, 400, false, 'jobId, date, hours (0.25-24), and description are required');
  }

  const job = await Job.findById(jobId);
  if (!job) return apiResponse(res, 404, false, 'Job not found');
  const assignment = await JobAssignment.findOne({ jobId, workerId: req.user._id });
  if (!assignment) return apiResponse(res, 403, false, 'You are not assigned to this job');

  const rate = job.hourlyRate || 0;
  const log = await TimeLog.create({
    jobId,
    workerId: req.user._id,
    employerId: job.employerId,
    date: new Date(date),
    hours: numHours,
    hourlyRate: rate,
    amount: Math.round(numHours * rate),
    description: String(description).trim().slice(0, 500),
  });

  apiResponse(res, 201, true, 'Time entry logged', { timeLog: log });
});

const getJobTimeLogs = asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const job = await Job.findById(jobId);
  if (!job) return apiResponse(res, 404, false, 'Job not found');

  const isEmployer = String(job.employerId) === String(req.user._id);
  const assignment = await JobAssignment.findOne({ jobId, workerId: req.user._id });
  if (!isEmployer && !assignment && req.user.role !== 'admin') {
    return apiResponse(res, 403, false, 'Not authorized to view time logs');
  }

  const logs = await TimeLog.find({ jobId })
    .populate('workerId', 'name')
    .sort({ date: -1 });
  const totalHours = logs.reduce((s, l) => s + (l.hours || 0), 0);
  const approvedHours = logs.filter((l) => l.status === 'approved').reduce((s, l) => s + (l.hours || 0), 0);

  apiResponse(res, 200, true, 'Time logs retrieved', { logs, totalHours, approvedHours });
});

const reviewTimeLog = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return apiResponse(res, 400, false, 'Status must be approved or rejected');
  }
  const log = await TimeLog.findOne({ _id: req.params.id, employerId: req.user._id });
  if (!log) return apiResponse(res, 404, false, 'Time log not found');
  log.status = status;
  log.reviewedAt = new Date();
  await log.save();
  apiResponse(res, 200, true, `Time entry ${status}`, { timeLog: log });
});

module.exports = { createTimeLog, getJobTimeLogs, reviewTimeLog };
