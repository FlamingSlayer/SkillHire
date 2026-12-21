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
  getFlaggedAttempts,
  getAssessmentQuestionsAdmin,
  addAssessmentQuestion,
  updateAssessmentQuestion,
  deleteAssessmentQuestion,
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
router.get('/admin/flagged', protect, authorize('admin'), getFlaggedAttempts);
router.get('/:id/questions', protect, authorize('admin'), getAssessmentQuestionsAdmin);
router.post('/:id/questions', protect, authorize('admin'), addAssessmentQuestion);
router.put('/:id/questions/:questionId', protect, authorize('admin'), updateAssessmentQuestion);
router.delete('/:id/questions/:questionId', protect, authorize('admin'), deleteAssessmentQuestion);
router.get('/:id', protect, getAssessmentById);
router.post('/:id/submit', protect, authorize('worker'), submitAssessment);
router.post('/', protect, authorize('admin'), createAssessment);

module.exports = router;
