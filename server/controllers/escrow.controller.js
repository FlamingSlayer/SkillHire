const Escrow = require('../models/Escrow');
const EmployerProfile = require('../models/EmployerProfile');
const WorkerProfile = require('../models/WorkerProfile');
const { asyncHandler, apiResponse } = require('../utils/helpers');
const { releaseEscrow } = require('../services/escrow.service');

// Get wallet summary & escrow transactions
const getWalletSummary = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const role = req.user.role;

  let walletBalance = 0;
  let escrowHeld = 0;
  let transactions = [];

  if (role === 'worker') {
    const profile = await WorkerProfile.findOne({ userId });
    walletBalance = profile?.walletBalance || 0;
    escrowHeld = profile?.escrowHeld || 0;

    transactions = await Escrow.find({ workerId: userId })
      .populate('employerId', 'name email avatar')
      .populate('jobId', 'title budget status')
      .sort({ createdAt: -1 });
  } else {
    const profile = await EmployerProfile.findOne({ userId });
    walletBalance = profile?.walletBalance ?? 50000;
    escrowHeld = profile?.escrowHeld ?? 0;

    transactions = await Escrow.find({ employerId: userId })
      .populate('workerId', 'name email avatar')
      .populate('jobId', 'title budget status')
      .sort({ createdAt: -1 });
  }

  apiResponse(res, 200, true, 'Wallet summary retrieved', {
    walletBalance,
    escrowHeld,
    transactions,
    currency: '₹',
  });
});

// Employer or Admin releases escrow manually
const releaseEscrowByJob = asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const query = { jobId, status: 'held' };
  if (req.user.role !== 'admin') {
    query.employerId = req.user._id;
  }

  const escrow = await Escrow.findOne(query);
  if (!escrow) {
    return apiResponse(res, 404, false, 'No active escrow found for this job');
  }

  const updatedEscrow = await releaseEscrow(jobId, escrow.workerId);
  apiResponse(res, 200, true, 'Escrow funds released to worker successfully', { escrow: updatedEscrow });
});

// Get escrow details for a job
const getJobEscrow = asyncHandler(async (req, res) => {
  const escrows = await Escrow.find({ jobId: req.params.jobId })
    .populate('employerId', 'name avatar')
    .populate('workerId', 'name avatar');

  if (req.user.role !== 'admin') {
    const isAuthorized = escrows.some(
      (e) =>
        e.employerId?._id?.toString() === req.user._id.toString() ||
        e.workerId?._id?.toString() === req.user._id.toString()
    );
    if (escrows.length > 0 && !isAuthorized) {
      return apiResponse(res, 403, false, 'Not authorized to view escrow for this job');
    }
  }

  apiResponse(res, 200, true, 'Job escrow status retrieved', {
    escrow: escrows[0] || null,
    escrows,
  });
});

module.exports = {
  getWalletSummary,
  releaseEscrowByJob,
  getJobEscrow,
};
