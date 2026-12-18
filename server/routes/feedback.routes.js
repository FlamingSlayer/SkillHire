const express = require('express');
const router = express.Router();
const { submitFeedback, getWorkerFeedback, getEmployerFeedback, getJobFeedback } = require('../controllers/feedback.controller');
const { protect } = require('../middleware/auth.middleware');

router.post('/', protect, submitFeedback);
router.get('/worker/:id', protect, getWorkerFeedback);
router.get('/employer/:id', protect, getEmployerFeedback);
router.get('/job/:jobId', protect, getJobFeedback);

module.exports = router;
