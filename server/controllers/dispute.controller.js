const Dispute = require('../models/Dispute');
const Job = require('../models/Job');
const JobAssignment = require('../models/JobAssignment');
const Escrow = require('../models/Escrow');
const User = require('../models/User');
const { DISPUTE_STATUS } = require('../config/constants');
const { asyncHandler, apiResponse, paginate } = require('../utils/helpers');
const { createNotification } = require('../services/notification.service');
const { releaseEscrow, refundEscrow } = require('../services/escrow.service');

// Raise a dispute
const raiseDispute = asyncHandler(async (req, res) => {
  const { jobId, againstUser, reason, description, evidence } = req.body;

  // Verify job exists
  const job = await Job.findById(jobId);
  if (!job) return apiResponse(res, 404, false, 'Job not found');

  // Verify target user exists
  const target = await User.findById(againstUser);
  if (!target) return apiResponse(res, 404, false, 'Target user not found');

  // Can't dispute yourself
  if (againstUser === req.user._id.toString()) {
    return apiResponse(res, 400, false, 'Cannot raise a dispute against yourself');
  }

  // Verify both parties are connected to this job (employer + assigned worker)
  const isEmployer = job.employerId.toString() === req.user._id.toString();
  const assignment = await JobAssignment.findOne({
    jobId,
    workerId: isEmployer ? againstUser : req.user._id,
  });

  if (!assignment || (!isEmployer && job.employerId.toString() !== againstUser)) {
    return apiResponse(res, 403, false, 'Disputes can only be raised between the job employer and an assigned worker');
  }

  const dispute = await Dispute.create({
    jobId,
    raisedBy: req.user._id,
    againstUser,
    reason,
    description,
    evidence: evidence || [],
  });

  // Freeze related assignment and escrow while disputed
  assignment.status = 'disputed';
  await assignment.save();
  await Escrow.updateMany(
    { jobId, workerId: assignment.workerId, status: 'held' },
    { status: 'disputed' }
  );
  await Job.findByIdAndUpdate(jobId, { escrowStatus: 'disputed' });

  // Notify the other party
  await createNotification(
    againstUser,
    'dispute-raised',
    'Dispute Filed',
    `A dispute has been raised regarding "${job.title}"`,
    'dispute',
    dispute._id
  );

  apiResponse(res, 201, true, 'Dispute raised successfully', { dispute });
});

// Get my disputes
const getMyDisputes = asyncHandler(async (req, res) => {
  const disputes = await Dispute.find({
    $or: [{ raisedBy: req.user._id }, { againstUser: req.user._id }],
  })
    .populate('jobId', 'title')
    .populate('raisedBy', 'name avatar role')
    .populate('againstUser', 'name avatar role')
    .populate('resolvedBy', 'name')
    .sort({ createdAt: -1 });

  apiResponse(res, 200, true, 'Disputes retrieved', { disputes });
});

// Admin: Get all disputes
const getAllDisputes = asyncHandler(async (req, res) => {
  const { status, page, limit } = req.query;
  const { skip, limit: lim } = paginate(page, limit);

  let query = {};
  if (status) query.status = status;

  const disputes = await Dispute.find(query)
    .populate('jobId', 'title budget')
    .populate('raisedBy', 'name avatar role')
    .populate('againstUser', 'name avatar role')
    .populate('resolvedBy', 'name')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(lim);

  const total = await Dispute.countDocuments(query);

  apiResponse(res, 200, true, 'Disputes retrieved', {
    disputes,
    pagination: { page: parseInt(page) || 1, limit: lim, total, pages: Math.ceil(total / lim) },
  });
});

// Admin: Resolve dispute
const resolveDispute = asyncHandler(async (req, res) => {
  const { status, resolution, adminNotes } = req.body;

  if (!Object.values(DISPUTE_STATUS).includes(status)) {
    return apiResponse(res, 400, false, 'Invalid dispute status');
  }

  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) return apiResponse(res, 404, false, 'Dispute not found');

  dispute.status = status;
  dispute.resolution = resolution || '';
  dispute.adminNotes = adminNotes || '';
  dispute.resolvedBy = req.user._id;
  dispute.resolvedAt = new Date();
  await dispute.save();

  const job = await Job.findById(dispute.jobId);
  const workerId = job && job.employerId.toString() === dispute.raisedBy.toString()
    ? dispute.againstUser
    : dispute.raisedBy;

  if (status === 'resolved' && job) {
    if (resolution === 'worker-favor') {
      await releaseEscrow(job._id, workerId, { includeDisputed: true });
      await JobAssignment.findOneAndUpdate(
        { jobId: job._id, workerId },
        { status: 'completed', completedAt: new Date() }
      );
    } else if (resolution === 'employer-favor') {
      await refundEscrow(job._id, adminNotes || 'Dispute resolved in favor of employer', workerId);
    } else {
      // Other outcomes (e.g. mutual-agreement / partial-refund): unfreeze escrow back to held
      await Escrow.updateMany({ jobId: job._id, workerId, status: 'disputed' }, { status: 'held' });
    }
  } else if (status === 'dismissed' && job) {
    await Escrow.updateMany({ jobId: job._id, workerId, status: 'disputed' }, { status: 'held' });
    await JobAssignment.findOneAndUpdate(
      { jobId: job._id, workerId, status: 'disputed' },
      { status: 'in-progress' }
    );
  }

  // Notify both parties
  const jobTitle = job?.title || 'a job';

  await createNotification(
    dispute.raisedBy,
    'dispute-resolved',
    'Dispute Resolved',
    `Your dispute regarding "${jobTitle}" has been ${status}`,
    'dispute',
    dispute._id
  );

  await createNotification(
    dispute.againstUser,
    'dispute-resolved',
    'Dispute Resolved',
    `The dispute regarding "${jobTitle}" has been ${status}`,
    'dispute',
    dispute._id
  );

  apiResponse(res, 200, true, 'Dispute resolved', { dispute });
});

module.exports = { raiseDispute, getMyDisputes, getAllDisputes, resolveDispute };
