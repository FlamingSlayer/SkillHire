const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { scheduleInterview, getMyInterviews, updateInterviewStatus } = require('../controllers/interview.controller');

router.use(protect);
router.get('/my', getMyInterviews);
router.post('/', authorize('employer'), scheduleInterview);
router.put('/:id/status', updateInterviewStatus);

module.exports = router;
