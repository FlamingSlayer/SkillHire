const Escrow = require('../models/Escrow');
const EmployerProfile = require('../models/EmployerProfile');
const WorkerProfile = require('../models/WorkerProfile');
const { asyncHandler, apiResponse } = require('../utils/helpers');
const { releaseEscrow, releaseMilestoneEscrow } = require('../services/escrow.service');
const {
  getGatewayStatus,
  createTopUpOrder,
  verifyAndCreditTopUp,
  handleRazorpayWebhook,
  requestWorkerWithdrawal,
  getWalletTransactions,
} = require('../services/payment.service');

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
    const defaultBalance = process.env.NODE_ENV === 'production' ? 0 : 50000;
    walletBalance = profile?.walletBalance ?? defaultBalance;
    escrowHeld = profile?.escrowHeld ?? 0;

    transactions = await Escrow.find({ employerId: userId })
      .populate('workerId', 'name email avatar')
      .populate('jobId', 'title budget status')
      .sort({ createdAt: -1 });
  }

  const walletTransactions = await getWalletTransactions(userId);

  apiResponse(res, 200, true, 'Wallet summary retrieved', {
    walletBalance,
    escrowHeld,
    transactions,
    walletTransactions,
    currency: '₹',
    gateway: getGatewayStatus(),
  });
});

// Return active payment gateway status (Razorpay or dev sandbox)
const getPaymentGateway = asyncHandler(async (req, res) => {
  apiResponse(res, 200, true, 'Payment gateway status retrieved', getGatewayStatus());
});

// Employer creates a wallet top-up order
const createWalletTopUpOrder = asyncHandler(async (req, res) => {
  try {
    const order = await createTopUpOrder({
      userId: req.user._id,
      role: req.user.role,
      amount: req.body?.amount,
    });
    apiResponse(res, 201, true, 'Top-up order created', order);
  } catch (error) {
    apiResponse(res, error.statusCode || 400, false, error.message);
  }
});

// Employer verifies top-up payment and credits wallet balance
const verifyWalletTopUp = asyncHandler(async (req, res) => {
  try {
    const result = await verifyAndCreditTopUp({
      userId: req.user._id,
      orderId: req.body?.orderId,
      paymentId: req.body?.paymentId,
      signature: req.body?.signature,
      amount: req.body?.amount,
    });
    apiResponse(res, 200, true, `₹${result.credited} added to wallet balance`, result);
  } catch (error) {
    apiResponse(res, error.statusCode || 400, false, error.message);
  }
});

// Worker requests payout withdrawal from cleared wallet balance
const withdrawWorkerWallet = asyncHandler(async (req, res) => {
  try {
    const result = await requestWorkerWithdrawal({
      userId: req.user._id,
      amount: req.body?.amount,
      destination: req.body?.destination || 'Verified Bank / UPI',
    });
    apiResponse(res, 200, true, `Withdrawal of ₹${result.withdrawn} initiated`, result);
  } catch (error) {
    apiResponse(res, error.statusCode || 400, false, error.message);
  }
});

// Public raw-body webhook for Razorpay payment & payout events
const handlePaymentWebhook = asyncHandler(async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const result = await handleRazorpayWebhook(req.body, signature);
    apiResponse(res, 200, true, 'Webhook processed', result);
  } catch (error) {
    apiResponse(res, error.statusCode || 400, false, error.message);
  }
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

// Employer or Admin releases a specific milestone escrow payout
const releaseMilestoneByJob = asyncHandler(async (req, res) => {
  const { jobId, milestoneIndex } = req.params;
  const idx = Number(milestoneIndex);
  const query = { jobId, milestoneIndex: idx, status: 'held' };
  if (req.user.role !== 'admin') {
    query.employerId = req.user._id;
  }

  const escrow = await Escrow.findOne(query);
  if (!escrow) {
    return apiResponse(res, 404, false, 'No active held escrow found for this milestone');
  }

  const updated = await releaseMilestoneEscrow(jobId, escrow.workerId, idx);
  apiResponse(res, 200, true, `Milestone payout released (₹${updated.amount})`, { escrow: updated });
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
  getPaymentGateway,
  createWalletTopUpOrder,
  verifyWalletTopUp,
  withdrawWorkerWallet,
  handlePaymentWebhook,
  releaseEscrowByJob,
  releaseMilestoneByJob,
  getJobEscrow,
};
