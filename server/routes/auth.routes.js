const express = require('express');
const router = express.Router();
const {
  register,
  login,
  getMe,
  refreshAccessToken,
  forgotPassword,
  resetPassword,
  getPlatformStats,
} = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth.middleware');

router.get('/platform-stats', getPlatformStats);
router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.post('/refresh', refreshAccessToken);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

module.exports = router;
