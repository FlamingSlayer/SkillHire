const express = require('express');
const router = express.Router();
const {
  register,
  login,
  logout,
  getMe,
  refreshAccessToken,
  forgotPassword,
  resetPassword,
  getPlatformStats,
  getOAuthProviders,
  startOAuth,
  handleOAuthCallback,
  sendEmailVerificationOtp,
  confirmEmailVerificationOtp,
  changePassword,
  deactivateAccount,
} = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth.middleware');

router.get('/platform-stats', getPlatformStats);
router.get('/oauth/providers', getOAuthProviders);
router.get('/oauth/:provider', startOAuth);
router.get('/oauth/:provider/callback', handleOAuthCallback);
router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.post('/refresh', refreshAccessToken);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.post('/email-verification/send', protect, sendEmailVerificationOtp);
router.post('/email-verification/confirm', protect, confirmEmailVerificationOtp);
router.post('/change-password', protect, changePassword);
router.post('/deactivate-account', protect, deactivateAccount);

module.exports = router;
