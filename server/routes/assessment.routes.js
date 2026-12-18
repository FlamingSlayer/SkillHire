const express = require('express');
const router = express.Router();
const { getAssessments, getAssessmentById, submitAssessment, getMyResults, createAssessment } = require('../controllers/assessment.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.get('/', protect, getAssessments);
router.get('/results', protect, authorize('worker'), getMyResults);
router.get('/:id', protect, getAssessmentById);
router.post('/:id/submit', protect, authorize('worker'), submitAssessment);
router.post('/', protect, authorize('admin'), createAssessment);

module.exports = router;
