const express = require('express');
const router = express.Router();
const {
  createJob,
  getJobs,
  getPublicJobs,
  getJobById,
  getMyJobs,
  updateJob,
  deleteJob,
  createFlashTask,
  claimFlashTask,
  getActiveFlashTasks,
  aiScopeJob,
  requestChangeOrder,
  respondChangeOrder,
} = require('../controllers/job.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

// AI Scoper & Flash tasks
router.post('/ai-scope', protect, authorize('employer', 'admin'), aiScopeJob);
router.post('/flash', protect, authorize('employer'), createFlashTask);
router.get('/flash/active', protect, getActiveFlashTasks);
router.get('/public', getPublicJobs);
router.post('/flash/:id/claim', protect, authorize('worker'), claimFlashTask);

router.post('/', protect, authorize('employer'), createJob);
router.get('/', protect, getJobs);
router.get('/my-jobs', protect, authorize('employer'), getMyJobs);
router.get('/:id', protect, getJobById);
router.put('/:id', protect, authorize('employer'), updateJob);
router.post('/:id/change-request', protect, requestChangeOrder);
router.put('/:id/change-request/:requestId', protect, respondChangeOrder);
router.delete('/:id', protect, authorize('employer'), deleteJob);

module.exports = router;
