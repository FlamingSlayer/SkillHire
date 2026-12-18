const Feedback = require('../models/Feedback');
const JobAssignment = require('../models/JobAssignment');
const Job = require('../models/Job');
const ProofOfWork = require('../models/ProofOfWork');
const WorkerSkill = require('../models/WorkerSkill');
const { asyncHandler, apiResponse } = require('../utils/helpers');
const { updateWorkerReputation, updateEmployerReputation } = require('../services/reputation.service');
const { createNotification } = require('../services/notification.service');

// Submit feedback (employer→worker or worker→employer)
const submitFeedback = asyncHandler(async (req, res) => {
  const {
    jobId, toUserId, type,
    technicalSkill, qualityOfWork, communication, timeliness, problemSolving, professionalism,
    jobDescriptionAccuracy, employerCommunication, paymentReliability, employerProfessionalism,
    overallRating, writtenFeedback,
  } = req.body;

  const numericOverall = Number(overallRating);
  if (!Number.isFinite(numericOverall) || numericOverall < 1 || numericOverall > 5) {
    return apiResponse(res, 400, false, 'Overall rating must be between 1 and 5');
  }

  // Validate job exists
  const job = await Job.findById(jobId);
  if (!job) return apiResponse(res, 404, false, 'Job not found');

  // Verify sender & recipient are legitimate participants of a completed assignment on this job
  const isEmployerSubmitting = job.employerId.toString() === req.user._id.toString();
  let resolvedType = type;
  let assignment;

  if (isEmployerSubmitting) {
    if (type && type !== 'employer-to-worker') {
      return apiResponse(res, 400, false, 'Employers must submit employer-to-worker feedback');
    }
    resolvedType = 'employer-to-worker';
    assignment = await JobAssignment.findOne({
      jobId,
      workerId: toUserId,
      status: 'completed',
    });
  } else {
    if (type && type !== 'worker-to-employer') {
      return apiResponse(res, 400, false, 'Workers must submit worker-to-employer feedback');
    }
    if (!toUserId || toUserId.toString() !== job.employerId.toString()) {
      return apiResponse(res, 403, false, 'Workers can only rate the job employer');
    }
    resolvedType = 'worker-to-employer';
    assignment = await JobAssignment.findOne({
      jobId,
      workerId: req.user._id,
      status: 'completed',
    });
  }

  if (!assignment) {
    return apiResponse(res, 403, false, 'Feedback can only be given for completed jobs you participated in');
  }

  // Check for duplicate feedback
  const existing = await Feedback.findOne({ jobId, fromUserId: req.user._id, toUserId });
  if (existing) return apiResponse(res, 400, false, 'You have already given feedback for this job');

  // Check if the counterpart (other party) has already submitted feedback
  const counterpartFeedback = await Feedback.findOne({
    jobId,
    fromUserId: toUserId,
    toUserId: req.user._id,
  });

  const shouldReveal = !!counterpartFeedback;

  const feedback = await Feedback.create({
    jobId,
    fromUserId: req.user._id,
    toUserId,
    type: resolvedType,
    technicalSkill, qualityOfWork, communication, timeliness, problemSolving, professionalism,
    jobDescriptionAccuracy, employerCommunication, paymentReliability, employerProfessionalism,
    overallRating,
    writtenFeedback,
    isRevealed: shouldReveal,
    revealedAt: shouldReveal ? new Date() : null,
  });

  if (shouldReveal) {
    // Reveal both feedbacks atomically
    counterpartFeedback.isRevealed = true;
    counterpartFeedback.revealedAt = new Date();
    await counterpartFeedback.save();

    // Determine who was employer and who was worker
    const employerWorkerFeedback = resolvedType === 'employer-to-worker' ? feedback : counterpartFeedback;
    const workerUserId = employerWorkerFeedback.toUserId;
    const employerUserId = employerWorkerFeedback.fromUserId;

    // Update reputation scores for both
    await updateWorkerReputation(workerUserId);
    await updateEmployerReputation(employerUserId);

    // Update worker skill verification to work-verified
    const jobSkillIds = job.requiredSkills.map((s) => s.skillId);
    await WorkerSkill.updateMany(
      {
        workerId: workerUserId,
        skillId: { $in: jobSkillIds },
        verificationStatus: { $ne: 'work-verified' },
      },
      { verificationStatus: 'work-verified' }
    );

    // Create verified proof of work entry (guard against duplicates)
    const existingPow = await ProofOfWork.findOne({ jobId: job._id, feedbackId: employerWorkerFeedback._id });
    if (!existingPow) {
      await ProofOfWork.create({
        workerId: workerUserId,
        title: job.title,
        description: job.description,
        skillsUsed: jobSkillIds,
        jobId: job._id,
        feedbackId: employerWorkerFeedback._id,
        isVerified: true,
        clientRating: employerWorkerFeedback.overallRating,
        clientFeedback: employerWorkerFeedback.writtenFeedback,
        completionDate: new Date(),
      });
    }

    // Notify both users that blind reviews are now unlocked and visible
    await createNotification(
      toUserId,
      'feedback-revealed',
      'Dual-Blind Reviews Revealed!',
      `Both parties have submitted feedback for "${job.title}". Ratings are now live!`,
      'feedback',
      feedback._id
    );
    await createNotification(
      req.user._id,
      'feedback-revealed',
      'Dual-Blind Reviews Revealed!',
      `Both parties have submitted feedback for "${job.title}". Ratings are now live!`,
      'feedback',
      feedback._id
    );

    return apiResponse(res, 201, true, 'Dual-Blind feedback submitted and revealed!', {
      feedback,
      isRevealed: true,
      status: 'revealed',
    });
  } else {
    // Counterpart has not submitted yet: notify them to submit to reveal
    await createNotification(
      toUserId,
      'feedback-pending',
      'Action Required: Submit Feedback to Reveal',
      `Feedback was submitted for "${job.title}". Submit your review to unlock ratings!`,
      'job',
      job._id
    );

    return apiResponse(res, 201, true, 'Review saved in Blind Mode. It will be revealed once both parties submit.', {
      feedback: {
        _id: feedback._id,
        jobId: feedback.jobId,
        isRevealed: false,
        message: 'Feedback locked in Dual-Blind mode until counterparty submits',
      },
      isRevealed: false,
      status: 'blind_locked',
    });
  }
});

// Get feedback for a worker (only revealed reviews or user's own)
const getWorkerFeedback = asyncHandler(async (req, res) => {
  const feedbacks = await Feedback.find({
    toUserId: req.params.id,
    type: 'employer-to-worker',
    isRevealed: true,
  })
    .populate('fromUserId', 'name avatar')
    .populate('jobId', 'title')
    .sort({ createdAt: -1 });

  apiResponse(res, 200, true, 'Feedback retrieved', { feedbacks });
});

// Get feedback for an employer (only revealed reviews)
const getEmployerFeedback = asyncHandler(async (req, res) => {
  const feedbacks = await Feedback.find({
    toUserId: req.params.id,
    type: 'worker-to-employer',
    isRevealed: true,
  })
    .populate('fromUserId', 'name avatar')
    .populate('jobId', 'title')
    .sort({ createdAt: -1 });

  apiResponse(res, 200, true, 'Feedback retrieved', { feedbacks });
});

// Get feedback for a specific job (respects dual-blind rule)
const getJobFeedback = asyncHandler(async (req, res) => {
  const query = { jobId: req.params.jobId };
  // If not admin, only show revealed or own
  if (req.user && req.user.role !== 'admin') {
    query.$or = [
      { isRevealed: true },
      { fromUserId: req.user._id },
    ];
  }

  const feedbacks = await Feedback.find(query)
    .populate('fromUserId', 'name avatar')
    .populate('toUserId', 'name avatar')
    .sort({ createdAt: -1 });

  apiResponse(res, 200, true, 'Job feedback retrieved', { feedbacks });
});

module.exports = { submitFeedback, getWorkerFeedback, getEmployerFeedback, getJobFeedback };
