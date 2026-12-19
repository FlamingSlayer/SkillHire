const Application = require('../models/Application');
const Job = require('../models/Job');
const JobAssignment = require('../models/JobAssignment');
const WorkSubmission = require('../models/WorkSubmission');
const { asyncHandler, apiResponse, paginate, sanitizeHttpUrl } = require('../utils/helpers');
const { APPLICATION_STATUS } = require('../config/constants');
const { calculateMatchScore } = require('../services/matching.service');
const { createNotification } = require('../services/notification.service');
const { holdEscrow, releaseEscrow } = require('../services/escrow.service');
const { analyzeDeliverableUrl } = require('../services/prReviewer.service');

// Worker: Apply for job
const applyForJob = asyncHandler(async (req, res) => {
  const { jobId, coverNote, proposedRate, proposedTimeline, proposedMilestones } = req.body;

  const job = await Job.findById(jobId);
  if (!job) return apiResponse(res, 404, false, 'Job not found');
  if (job.status !== 'open') return apiResponse(res, 400, false, 'This job is no longer accepting applications');

  const existing = await Application.findOne({ jobId, workerId: req.user._id });
  if (existing) return apiResponse(res, 400, false, 'You have already applied for this job');

  // Enforce verified skill requirement if employer enabled it
  if (job.requireVerifiedSkills && Array.isArray(job.requiredSkills) && job.requiredSkills.length > 0) {
    const WorkerSkill = require('../models/WorkerSkill');
    const reqSkillIds = job.requiredSkills.map((rs) => rs.skillId).filter(Boolean);
    const verifiedMatch = await WorkerSkill.findOne({
      workerId: req.user._id,
      skillId: { $in: reqSkillIds },
      verificationStatus: { $in: ['assessment-verified', 'practical-verified', 'work-verified'] },
    });
    if (!verifiedMatch) {
      return apiResponse(
        res,
        400,
        false,
        'This job requires at least one verified skill matching the job requirements. Please pass a skill assessment first.'
      );
    }
  }

  // Calculate match score
  const matchInfo = await calculateMatchScore(req.user._id, job);

  const safeMilestones = Array.isArray(proposedMilestones)
    ? proposedMilestones
        .filter((m) => m && m.title && Number(m.percentage) > 0)
        .slice(0, 5)
        .map((m) => ({ title: String(m.title).trim().slice(0, 80), percentage: Number(m.percentage) }))
    : [];

  const application = await Application.create({
    jobId,
    workerId: req.user._id,
    coverNote,
    matchScore: matchInfo.totalScore,
    ...(proposedRate !== undefined && proposedRate !== '' ? { proposedRate: Math.max(0, Number(proposedRate) || 0) } : {}),
    ...(proposedTimeline ? { proposedTimeline: String(proposedTimeline).trim().slice(0, 100) } : {}),
    ...(safeMilestones.length > 0 ? { proposedMilestones: safeMilestones } : {}),
  });

  // Update job applicant count
  await Job.findByIdAndUpdate(jobId, { $inc: { applicantCount: 1 } });

  // Notify employer
  await createNotification(
    job.employerId,
    'application-received',
    'New Application',
    `A worker has applied for "${job.title}"`,
    'application',
    application._id
  );

  apiResponse(res, 201, true, 'Application submitted', { application, matchInfo });
});

// Worker: Get my applications
const getMyApplications = asyncHandler(async (req, res) => {
  const { status, page, limit } = req.query;
  const { skip, limit: lim } = paginate(page, limit);

  let query = { workerId: req.user._id };
  if (status) query.status = status;

  const applications = await Application.find(query)
    .populate({
      path: 'jobId',
      populate: [
        { path: 'requiredSkills.skillId' },
        { path: 'employerId', select: 'name avatar' },
      ],
    })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(lim);

  const total = await Application.countDocuments(query);

  apiResponse(res, 200, true, 'Applications retrieved', {
    applications,
    pagination: { page: parseInt(page) || 1, limit: lim, total, pages: Math.ceil(total / lim) },
  });
});

// Employer: Get applications for a job
const getJobApplications = asyncHandler(async (req, res) => {
  const job = await Job.findOne({ _id: req.params.jobId, employerId: req.user._id });
  if (!job) return apiResponse(res, 404, false, 'Job not found');

  const applications = await Application.find({ jobId: req.params.jobId })
    .populate('workerId', 'name avatar location')
    .sort({ matchScore: -1 });

  const SkillCertificate = require('../models/SkillCertificate');
  const workerIds = applications.map((a) => a.workerId?._id).filter(Boolean);
  const certs = await SkillCertificate.find({
    workerId: { $in: workerIds },
    validUntil: { $gt: new Date() },
  }).select('workerId certificateId skillName scorePercentage');

  const certsByWorker = new Map();
  certs.forEach((c) => {
    const key = c.workerId.toString();
    if (!certsByWorker.has(key)) certsByWorker.set(key, []);
    certsByWorker.get(key).push({
      certificateId: c.certificateId,
      skillName: c.skillName,
      scorePercentage: c.scorePercentage,
    });
  });

  const enriched = applications.map((a) => ({
    ...a.toObject(),
    certificates: certsByWorker.get(a.workerId?._id?.toString()) || [],
  }));

  apiResponse(res, 200, true, 'Applications retrieved', { applications: enriched, job });
});

// Employer: Update application status (shortlist, select, reject)
const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status, employerNotes } = req.body;
  if (!Object.values(APPLICATION_STATUS).includes(status)) {
    return apiResponse(res, 400, false, 'Invalid application status');
  }

  const application = await Application.findById(req.params.id).populate('jobId');

  if (!application || !application.jobId) return apiResponse(res, 404, false, 'Application or associated job not found');
  if (application.jobId.employerId.toString() !== req.user._id.toString()) {
    return apiResponse(res, 403, false, 'Not authorized');
  }
  if (typeof employerNotes === 'string') {
    application.employerNotes = employerNotes.slice(0, 1000);
    await application.save();
  }

  if (application.status === 'selected') {
    return apiResponse(res, 400, false, 'Applicant has already been selected');
  }

  if (status === 'selected') {
    // Atomically reserve a hire slot on an open job
    const job = await Job.findOneAndUpdate(
      {
        _id: application.jobId._id,
        status: 'open',
        $expr: { $lt: [{ $ifNull: ['$hiredCount', 0] }, { $ifNull: ['$workersNeeded', 1] }] },
      },
      { $inc: { hiredCount: 1 } },
      { returnDocument: 'after' }
    );
    if (!job) {
      return apiResponse(res, 400, false, 'This job is closed or required number of workers already hired');
    }

    // Smart Escrow: Lock employer funds before finalizing worker assignment
    try {
      await holdEscrow(job._id, req.user._id, application.workerId, job.budget);
    } catch (escrowErr) {
      await Job.findByIdAndUpdate(job._id, {
        $inc: { hiredCount: -1 },
        $set: { status: 'open' },
      });
      return apiResponse(res, escrowErr.statusCode || 400, false, escrowErr.message);
    }

    if ((job.hiredCount || 0) >= (job.workersNeeded || 1)) {
      job.status = 'in-progress';
      await job.save();
    }

    application.status = status;
    await application.save();

    await JobAssignment.create({
      jobId: job._id,
      workerId: application.workerId,
      dueDate: job.deadline,
    });

    await createNotification(
      application.workerId,
      'application-accepted',
      'Application Accepted!',
      `You have been selected for "${job.title}"`,
      'job',
      job._id
    );
  } else {
    application.status = status;
    await application.save();

    if (status === 'rejected') {
      await createNotification(
        application.workerId,
        'application-rejected',
        'Application Update',
        `Your application for "${application.jobId.title}" was not selected`,
        'job',
        application.jobId._id
      );
    }
  }

  apiResponse(res, 200, true, 'Application status updated', { application });
});

// Worker: Submit work
const submitWork = asyncHandler(async (req, res) => {
  const { assignmentId, jobId, description, deliverables } = req.body;

  let assignment;
  if (assignmentId) {
    assignment = await JobAssignment.findOne({ _id: assignmentId, workerId: req.user._id });
  } else if (jobId) {
    assignment = await JobAssignment.findOne({ jobId, workerId: req.user._id });
  }

  if (!assignment) return apiResponse(res, 404, false, 'Active assignment for this task not found');
  if (['completed', 'disputed'].includes(assignment.status)) {
    return apiResponse(res, 400, false, `Cannot submit work on a ${assignment.status} assignment`);
  }

  const isSafeWebmDataUrl = (val) =>
    typeof val === 'string' &&
    /^data:video\/webm(?:;codecs=[a-zA-Z0-9,._-]+)?;base64,[A-Za-z0-9+/=]+$/.test(val.trim());

  const sanitizedDeliverables = Array.isArray(deliverables)
    ? deliverables.map((d) => {
        if (d?.type === 'video' && isSafeWebmDataUrl(d?.url)) {
          return { ...d, url: d.url.trim() };
        }
        const cleanUrl = sanitizeHttpUrl(d?.url);
        if (d?.url && !cleanUrl) {
          throw Object.assign(new Error('Deliverable links must be valid http:// or https:// URLs'), { statusCode: 400 });
        }
        return { ...d, url: cleanUrl || '' };
      })
    : [];

  // Automated GitHub PR & Code Quality Review
  let codeQualityReport = { grade: 'N/A', score: 0, summary: 'Manual employer review pending' };
  const githubDeliverable = sanitizedDeliverables.find((d) => d.type === 'github' || (d.url && d.url.includes('github.com')));
  if (githubDeliverable) {
    try {
      codeQualityReport = await analyzeDeliverableUrl(githubDeliverable.url);
    } catch (analysisErr) {
      console.warn('Deliverable analysis warning:', analysisErr.message);
    }
  }

  const submission = await WorkSubmission.create({
    assignmentId: assignment._id,
    jobId: assignment.jobId,
    workerId: req.user._id,
    description,
    deliverables: sanitizedDeliverables,
    codeQualityReport,
  });

  assignment.status = 'submitted';
  await assignment.save();

  // Notify employer
  const job = await Job.findById(assignment.jobId);
  if (job?.employerId) {
    await createNotification(
      job.employerId,
      'work-submitted',
      'Work Submitted',
      `Work has been submitted for "${job.title}"`,
      'job',
      job._id
    );
  }

  apiResponse(res, 201, true, 'Work submitted', { submission });
});

// Employer: Review submission
const reviewSubmission = asyncHandler(async (req, res) => {
  const { status, revisionNotes } = req.body;
  if (!['approved', 'revision-requested', 'rejected'].includes(status)) {
    return apiResponse(res, 400, false, 'Invalid submission review status');
  }

  const submission = await WorkSubmission.findById(req.params.id);
  if (!submission) return apiResponse(res, 404, false, 'Submission not found');
  if (submission.status === 'approved') {
    return apiResponse(res, 400, false, 'Submission has already been approved');
  }

  const job = await Job.findById(submission.jobId);
  if (!job) return apiResponse(res, 404, false, 'Job not found');
  if (job.employerId.toString() !== req.user._id.toString()) {
    return apiResponse(res, 403, false, 'Not authorized');
  }

  submission.status = status;
  if (revisionNotes) submission.revisionNotes = revisionNotes;
  await submission.save();

  // Update assignment status
  const assignment = await JobAssignment.findById(submission.assignmentId);
  if (!assignment) return apiResponse(res, 404, false, 'Job assignment not found');

  if (status === 'approved') {
    assignment.status = 'completed';
    assignment.completedAt = new Date();
    await assignment.save();

    // Release Smart Escrow funds to this specific worker
    try {
      await releaseEscrow(job._id, assignment.workerId);
    } catch (escrowErr) {
      console.warn('Escrow release warning:', escrowErr.message);
    }

    // Check if all assignments for this job are completed
    const pendingAssignments = await JobAssignment.countDocuments({
      jobId: job._id,
      status: { $ne: 'completed' },
    });
    if (pendingAssignments === 0) {
      job.status = 'completed';
      await job.save();
    }

    await createNotification(
      submission.workerId,
      'work-approved',
      'Work Approved!',
      `Your work for "${job.title}" has been approved`,
      'job',
      job._id
    );
  } else if (status === 'revision-requested') {
    assignment.status = 'in-progress';
    await assignment.save();

    await createNotification(
      submission.workerId,
      'work-revision',
      'Revision Requested',
      `A revision has been requested for "${job.title}"`,
      'job',
      job._id
    );
  }

  apiResponse(res, 200, true, 'Submission reviewed', { submission });
});

// Worker: Get active assignments
const getMyAssignments = asyncHandler(async (req, res) => {
  const { status } = req.query;
  let query = { workerId: req.user._id };
  if (status) {
    const statuses = String(status).split(',').map((s) => s.trim()).filter(Boolean);
    query.status = statuses.length > 1 ? { $in: statuses } : statuses[0];
  }

  const assignments = await JobAssignment.find(query)
    .populate({
      path: 'jobId',
      populate: [
        { path: 'requiredSkills.skillId' },
        { path: 'employerId', select: 'name avatar' },
      ],
    })
    .sort({ createdAt: -1 });

  apiResponse(res, 200, true, 'Assignments retrieved', { assignments });
});

// Employer: Get submissions for a job
const getJobSubmissions = asyncHandler(async (req, res) => {
  const job = await Job.findOne({ _id: req.params.jobId, employerId: req.user._id });
  if (!job) return apiResponse(res, 404, false, 'Job not found');

  const submissions = await WorkSubmission.find({ jobId: req.params.jobId })
    .populate('workerId', 'name avatar')
    .sort({ submittedAt: -1 });

  apiResponse(res, 200, true, 'Submissions retrieved', { submissions });
});

// Employer: Send counter-offer on a proposal
const sendCounterOffer = asyncHandler(async (req, res) => {
  const { rate, timeline = '', note = '' } = req.body;
  const application = await Application.findById(req.params.id).populate('jobId');
  if (!application || !application.jobId) return apiResponse(res, 404, false, 'Application not found');
  if (application.jobId.employerId.toString() !== req.user._id.toString()) {
    return apiResponse(res, 403, false, 'Not authorized');
  }
  const numRate = Number(rate);
  if (!Number.isFinite(numRate) || numRate <= 0) {
    return apiResponse(res, 400, false, 'Counter-offer rate must be a positive number');
  }

  application.counterOffer = {
    rate: numRate,
    timeline: String(timeline).slice(0, 100),
    note: String(note).slice(0, 300),
    status: 'pending',
    offeredAt: new Date(),
  };
  application.status = 'offer-sent';
  await application.save();

  await createNotification(
    application.workerId,
    'counter-offer',
    'Counter-Offer Received',
    `New offer of ₹${numRate.toLocaleString()} for "${application.jobId.title}"`,
    'application',
    application._id
  );
  apiResponse(res, 200, true, 'Counter-offer sent', { application });
});

// Worker: Accept or decline employer counter-offer
const respondCounterOffer = asyncHandler(async (req, res) => {
  const { decision } = req.body;
  if (!['accepted', 'declined'].includes(decision)) {
    return apiResponse(res, 400, false, 'Decision must be accepted or declined');
  }
  const application = await Application.findOne({ _id: req.params.id, workerId: req.user._id }).populate('jobId');
  if (!application || application.counterOffer?.status !== 'pending') {
    return apiResponse(res, 404, false, 'Pending counter-offer not found');
  }
  application.counterOffer.status = decision;
  if (decision === 'accepted' && application.counterOffer.rate) {
    application.proposedRate = application.counterOffer.rate;
  }
  await application.save();
  apiResponse(res, 200, true, `Counter-offer ${decision}`, { application });
});

// Worker: Withdraw pending application
const withdrawApplication = asyncHandler(async (req, res) => {
  const application = await Application.findOne({ _id: req.params.id, workerId: req.user._id });
  if (!application) return apiResponse(res, 404, false, 'Application not found');
  if (application.status === 'selected') {
    return apiResponse(res, 400, false, 'Cannot withdraw an already hired application');
  }
  await Application.deleteOne({ _id: application._id });
  await Job.findByIdAndUpdate(application.jobId, { $inc: { applicantCount: -1 } });
  apiResponse(res, 200, true, 'Application withdrawn');
});

module.exports = {
  applyForJob, getMyApplications, getJobApplications,
  updateApplicationStatus, submitWork, reviewSubmission,
  getMyAssignments, getJobSubmissions,
  sendCounterOffer, respondCounterOffer, withdrawApplication,
};
