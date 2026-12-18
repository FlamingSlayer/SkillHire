const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { createTimeLog, getJobTimeLogs, reviewTimeLog } = require('../controllers/timeLog.controller');

router.use(protect);
router.post('/', authorize('worker'), createTimeLog);
router.get('/job/:jobId', getJobTimeLogs);
router.put('/:id/review', authorize('employer'), reviewTimeLog);

module.exports = router;
