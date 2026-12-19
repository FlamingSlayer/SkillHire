const express = require('express');
const router = express.Router();
const {
  getAssessments,
  getMySchedule,
  getAssessmentById,
  submitAssessment,
  getMyResults,
  getMyCertificates,
  verifyCertificate,
  getAdminAnalytics,
  createAssessment,
} = require('../controllers/assessment.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.get('/certificates/:certificateId', verifyCertificate);
router.get('/', protect, getAssessments);
router.get('/results', protect, authorize('worker'), getMyResults);
router.get('/my-schedule', protect, authorize('worker'), getMySchedule);
router.get('/my-certificates', protect, authorize('worker'), getMyCertificates);
router.get('/admin/analytics', protect, authorize('admin'), getAdminAnalytics);
router.get('/:id', protect, getAssessmentById);
router.post('/:id/submit', protect, authorize('worker'), submitAssessment);
router.post('/', protect, authorize('admin'), createAssessment);

module.exports = router;
