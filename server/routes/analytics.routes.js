const express = require('express');
const router = express.Router();
const { getWorkerAnalytics, getEmployerAnalytics } = require('../controllers/analytics.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.get('/worker', protect, authorize('worker'), getWorkerAnalytics);
router.get('/employer', protect, authorize('employer'), getEmployerAnalytics);

module.exports = router;
