const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const {
  getWalletSummary,
  getPaymentGateway,
  createWalletTopUpOrder,
  verifyWalletTopUp,
  withdrawWorkerWallet,
  releaseEscrowByJob,
  releaseMilestoneByJob,
  getJobEscrow,
} = require('../controllers/escrow.controller');

router.use(protect);

router.get('/wallet', getWalletSummary);
router.get('/gateway', getPaymentGateway);
router.post('/topup/order', authorize('employer', 'admin'), createWalletTopUpOrder);
router.post('/topup/verify', authorize('employer', 'admin'), verifyWalletTopUp);
router.post('/withdraw', authorize('worker'), withdrawWorkerWallet);
router.get('/job/:jobId', getJobEscrow);
router.post('/release/:jobId', authorize('employer', 'admin'), releaseEscrowByJob);
router.post('/release/:jobId/milestone/:milestoneIndex', authorize('employer', 'admin'), releaseMilestoneByJob);

module.exports = router;
