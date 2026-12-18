const express = require('express');
const router = express.Router();
const {
  getMyProfile,
  updateProfile,
  getWorkerById,
  getPublicWorkers,
  searchWorkers,
  updatePrivacy,
  generateGithubChallenge,
  syncGithubProfile,
  unlinkGithubProfile,
} = require('../controllers/worker.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.get('/profile', protect, authorize('worker'), getMyProfile);
router.put('/profile', protect, authorize('worker'), updateProfile);
router.put('/privacy', protect, authorize('worker'), updatePrivacy);
router.post('/github-challenge', protect, authorize('worker'), generateGithubChallenge);
router.post('/sync-github', protect, authorize('worker'), syncGithubProfile);
router.delete('/unlink-github', protect, authorize('worker'), unlinkGithubProfile);
router.get('/search', protect, authorize('employer', 'admin'), searchWorkers);
router.get('/public', getPublicWorkers);
router.get('/:id', getWorkerById);

module.exports = router;
