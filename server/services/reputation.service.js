const WorkerProfile = require('../models/WorkerProfile');
const EmployerProfile = require('../models/EmployerProfile');
const Feedback = require('../models/Feedback');
const JobAssignment = require('../models/JobAssignment');
const { calculateDecayedFeedback } = require('./feedbackDecay.service');

/**
 * Recalculate and update worker reputation after new feedback
 */
const updateWorkerReputation = async (workerId) => {
  try {
    const profile = await WorkerProfile.findOne({ userId: workerId });
    if (!profile) return;

    // Get all revealed employer-to-worker feedback
    const feedbacks = await Feedback.find({
      toUserId: workerId,
      type: 'employer-to-worker',
      isRevealed: true,
    });

    // Calculate average scores
    let totalTechnical = 0, totalQuality = 0, totalComm = 0, totalTimeliness = 0;
    let techCount = 0, qualityCount = 0, commCount = 0, timelinessCount = 0;
    let totalOverall = 0;
    let count = 0;

    feedbacks.forEach((fb) => {
      if (fb.technicalSkill) { totalTechnical += fb.technicalSkill; techCount++; }
      if (fb.qualityOfWork) { totalQuality += fb.qualityOfWork; qualityCount++; }
      if (fb.communication) { totalComm += fb.communication; commCount++; }
      if (fb.timeliness) { totalTimeliness += fb.timeliness; timelinessCount++; }
      totalOverall += fb.overallRating;
      count++;
    });

    profile.technicalScore = techCount > 0 ? Math.round((totalTechnical / techCount) * 10) / 10 : 0;
    profile.qualityScore = qualityCount > 0 ? Math.round((totalQuality / qualityCount) * 10) / 10 : 0;
    profile.communicationScore = commCount > 0 ? Math.round((totalComm / commCount) * 10) / 10 : 0;
    profile.timelinessScore = timelinessCount > 0 ? Math.round((totalTimeliness / timelinessCount) * 10) / 10 : 0;
    profile.overallRating = count > 0 ? Math.round((totalOverall / count) * 10) / 10 : 0;

    // Calculate reliability: successful jobs / accepted jobs
    const totalAccepted = await JobAssignment.countDocuments({ workerId });
    const totalCompleted = await JobAssignment.countDocuments({
      workerId,
      status: 'completed',
    });

    profile.totalJobsAccepted = totalAccepted;
    profile.totalJobsCompleted = totalCompleted;
    profile.reliabilityScore = totalAccepted > 0
      ? Math.round((totalCompleted / totalAccepted) * 100)
      : 0;
    profile.completionRate = profile.reliabilityScore;

    // On-time rate (jobs completed before due date)
    const completedAssignments = await JobAssignment.find({
      workerId,
      status: 'completed',
    });
    const onTimeCount = completedAssignments.filter(
      (a) => !a.dueDate || !a.completedAt || new Date(a.completedAt) <= new Date(a.dueDate)
    ).length;
    profile.onTimeRate = totalCompleted > 0
      ? Math.round((onTimeCount / totalCompleted) * 100)
      : 0;

    const decayed = await calculateDecayedFeedback(workerId);
    profile.decayedFeedbackScore = Math.round(decayed * 100) / 100;
    profile.decayedFeedbackUpdatedAt = new Date();

    await profile.save();
    return profile;
  } catch (error) {
    console.error('Error updating worker reputation:', error);
  }
};

/**
 * Recalculate and update employer reputation after new feedback
 */
const updateEmployerReputation = async (employerId) => {
  try {
    const profile = await EmployerProfile.findOne({ userId: employerId });
    if (!profile) return;

    const feedbacks = await Feedback.find({
      toUserId: employerId,
      type: 'worker-to-employer',
      isRevealed: true,
    });

    let totalComm = 0, totalPayment = 0, totalProf = 0, totalOverall = 0;
    let commCount = 0, paymentCount = 0, profCount = 0;
    let count = 0;

    feedbacks.forEach((fb) => {
      if (fb.employerCommunication) { totalComm += fb.employerCommunication; commCount++; }
      if (fb.paymentReliability) { totalPayment += fb.paymentReliability; paymentCount++; }
      if (fb.employerProfessionalism) { totalProf += fb.employerProfessionalism; profCount++; }
      totalOverall += fb.overallRating;
      count++;
    });

    profile.communicationScore = commCount > 0 ? Math.round((totalComm / commCount) * 10) / 10 : 0;
    profile.paymentReliability = paymentCount > 0 ? Math.round((totalPayment / paymentCount) * 10) / 10 : 0;
    profile.professionalism = profCount > 0 ? Math.round((totalProf / profCount) * 10) / 10 : 0;
    profile.overallRating = count > 0 ? Math.round((totalOverall / count) * 10) / 10 : 0;

    const decayed = await calculateDecayedFeedback(workerId);
    profile.decayedFeedbackScore = Math.round(decayed * 100) / 100;
    profile.decayedFeedbackUpdatedAt = new Date();

    await profile.save();
    return profile;
  } catch (error) {
    console.error('Error updating employer reputation:', error);
  }
};

module.exports = { updateWorkerReputation, updateEmployerReputation };
