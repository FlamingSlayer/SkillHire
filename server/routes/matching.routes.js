const express = require('express');
const router = express.Router();
const { getRecommendedWorkers, getMatchBreakdown, naturalLanguageSearch } = require('../controllers/matching.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.get('/workers/:jobId', protect, authorize('employer'), getRecommendedWorkers);
router.post('/nl-search', protect, authorize('employer', 'admin'), naturalLanguageSearch);
router.get('/score/:workerId/:jobId', protect, getMatchBreakdown);

module.exports = router;
