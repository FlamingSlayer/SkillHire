const Interview = require('../models/Interview');
const User = require('../models/User');
const { createNotification } = require('../services/notification.service');
const { asyncHandler, apiResponse, sanitizeHttpUrl } = require('../utils/helpers');

const scheduleInterview = asyncHandler(async (req, res) => {
  const { workerId, jobId, scheduledFor, durationMinutes = 30, timezone = 'Asia/Kolkata', meetingLink = '', notes = '' } = req.body;
  if (!workerId || !scheduledFor) {
    return apiResponse(res, 400, false, 'workerId and scheduledFor are required');
  }
  const slotDate = new Date(scheduledFor);
  if (Number.isNaN(slotDate.getTime())) {
    return apiResponse(res, 400, false, 'Invalid interview date/time');
  }
  const cleanLink = meetingLink ? sanitizeHttpUrl(meetingLink) : '';
  if (meetingLink && cleanLink === null) {
    return apiResponse(res, 400, false, 'Meeting link must be a valid http(s) URL');
  }

  const worker = await User.findOne({ _id: workerId, role: 'worker', isActive: true }).select('name');
  if (!worker) return apiResponse(res, 404, false, 'Worker not found');

  const interview = await Interview.create({
    jobId: jobId || null,
    employerId: req.user._id,
    workerId,
    scheduledFor: slotDate,
    durationMinutes: Math.min(120, Math.max(15, Number(durationMinutes) || 30)),
    timezone,
    meetingLink: cleanLink || '',
    notes: String(notes || '').slice(0, 500),
    status: 'proposed',
  });

  await createNotification(
    workerId,
    'interview-scheduled',
    'Interview Slot Proposed',
    `${req.user.name} proposed a ${interview.durationMinutes}-min screening call for ${slotDate.toLocaleString()}`,
    'interview',
    interview._id
  );

  apiResponse(res, 201, true, 'Interview scheduled', { interview });
});

const getMyInterviews = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'employer'
    ? { employerId: req.user._id }
    : { workerId: req.user._id };
  const interviews = await Interview.find(filter)
    .populate('employerId', 'name avatar')
    .populate('workerId', 'name avatar')
    .populate('jobId', 'title')
    .sort({ scheduledFor: 1 });
  apiResponse(res, 200, true, 'Interviews retrieved', { interviews });
});

const updateInterviewStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['confirmed', 'completed', 'cancelled'].includes(status)) {
    return apiResponse(res, 400, false, 'Invalid interview status');
  }
  const interview = await Interview.findOne({
    _id: req.params.id,
    $or: [{ employerId: req.user._id }, { workerId: req.user._id }],
  });
  if (!interview) return apiResponse(res, 404, false, 'Interview not found');
  interview.status = status;
  await interview.save();
  apiResponse(res, 200, true, `Interview marked as ${status}`, { interview });
});

module.exports = { scheduleInterview, getMyInterviews, updateInterviewStatus };
