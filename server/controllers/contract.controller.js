const Contract = require('../models/Contract');
const Job = require('../models/Job');
const JobAssignment = require('../models/JobAssignment');
const { asyncHandler, apiResponse } = require('../utils/helpers');

const buildTermsSnapshot = (job) =>
  `Scope: ${job.title} | Budget: ₹${job.budget} | Max Revisions: ${job.maxRevisions ?? 2} | IP Assignment: Full ownership transfers upon full escrow release | Confidentiality: Both parties agree not to disclose proprietary materials.`;

const getOrCreateContractByJob = asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const job = await Job.findById(jobId);
  if (!job) return apiResponse(res, 404, false, 'Job not found');

  const assignment = await JobAssignment.findOne({ jobId });
  const isEmployer = String(job.employerId) === String(req.user._id);
  const isWorker = assignment && String(assignment.workerId) === String(req.user._id);
  if (!isEmployer && !isWorker && req.user.role !== 'admin') {
    return apiResponse(res, 403, false, 'Not authorized to view this contract');
  }

  let contract = await Contract.findOne({ jobId })
    .populate('employerId', 'name email')
    .populate('workerId', 'name email');

  if (!contract && assignment) {
    contract = await Contract.create({
      jobId,
      employerId: job.employerId,
      workerId: assignment.workerId,
      scopeSummary: job.title,
      budget: job.budget,
      maxRevisions: job.maxRevisions ?? 2,
      termsSnapshot: buildTermsSnapshot(job),
    });
    contract = await Contract.findById(contract._id)
      .populate('employerId', 'name email')
      .populate('workerId', 'name email');
  }

  apiResponse(res, 200, true, 'Contract retrieved', { contract });
});

const acceptContract = asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const contract = await Contract.findOne({ jobId });
  if (!contract) return apiResponse(res, 404, false, 'Contract not found for this job');

  const userId = String(req.user._id);
  if (String(contract.employerId) === userId) {
    contract.employerAcceptedAt = new Date();
  } else if (String(contract.workerId) === userId) {
    contract.workerAcceptedAt = new Date();
  } else {
    return apiResponse(res, 403, false, 'Not authorized to sign this contract');
  }

  if (contract.employerAcceptedAt && contract.workerAcceptedAt) {
    contract.status = 'active';
  }
  await contract.save();
  apiResponse(res, 200, true, 'Digital contract accepted', { contract });
});

module.exports = { getOrCreateContractByJob, acceptContract };
