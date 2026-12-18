const express = require('express');
const router = express.Router();
const {
  applyForJob, getMyApplications, getJobApplications,
  updateApplicationStatus, submitWork, reviewSubmission,
  getMyAssignments, getJobSubmissions,
  sendCounterOffer, respondCounterOffer, withdrawApplication,
} = require('../controllers/application.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

// Worker routes
router.post('/apply', protect, authorize('worker'), applyForJob);
router.get('/my-applications', protect, authorize('worker'), getMyApplications);
router.get('/my-assignments', protect, authorize('worker'), getMyAssignments);
router.post('/submit-work', protect, authorize('worker'), submitWork);
router.delete('/:id', protect, authorize('worker'), withdrawApplication);

// Employer routes
router.get('/job/:jobId', protect, authorize('employer'), getJobApplications);
router.get('/job/:jobId/submissions', protect, authorize('employer'), getJobSubmissions);
router.put('/:id/status', protect, authorize('employer'), updateApplicationStatus);
router.put('/:id/counter-offer', protect, authorize('employer'), sendCounterOffer);
router.put('/:id/counter-offer/respond', protect, authorize('worker'), respondCounterOffer);
router.put('/submissions/:id/review', protect, authorize('employer'), reviewSubmission);

module.exports = router;
