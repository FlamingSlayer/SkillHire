const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const {
  getWalletSummary,
  releaseEscrowByJob,
  getJobEscrow,
} = require('../controllers/escrow.controller');

router.use(protect);

router.get('/wallet', getWalletSummary);
router.get('/job/:jobId', getJobEscrow);
router.post('/release/:jobId', authorize('employer', 'admin'), releaseEscrowByJob);

module.exports = router;
