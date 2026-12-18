const express = require('express');
const router = express.Router();
const { getRecommendedWorkers, getMatchBreakdown } = require('../controllers/matching.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.get('/workers/:jobId', protect, authorize('employer'), getRecommendedWorkers);
router.get('/score/:workerId/:jobId', protect, getMatchBreakdown);

module.exports = router;
