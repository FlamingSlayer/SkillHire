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
  getOAuthProviders,
  startOAuth,
  handleOAuthCallback,
} = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth.middleware');

router.get('/platform-stats', getPlatformStats);
router.get('/oauth/providers', getOAuthProviders);
router.get('/oauth/:provider', startOAuth);
router.get('/oauth/:provider/callback', handleOAuthCallback);
router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.post('/refresh', refreshAccessToken);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

module.exports = router;
