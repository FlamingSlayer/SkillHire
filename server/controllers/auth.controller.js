const User = require('../models/User');
const WorkerProfile = require('../models/WorkerProfile');
const EmployerProfile = require('../models/EmployerProfile');
const {
  REFRESH_COOKIE,
  parseCookies,
  generateAccessToken,
  generateRefreshToken,
  setAuthCookies,
  clearAuthCookies,
  verifyRefreshToken,
} = require('../utils/jwt');
const { asyncHandler, apiResponse } = require('../utils/helpers');
const { isSmtpConfigured, sendPasswordResetEmail } = require('../services/email.service');
const crypto = require('crypto');

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role, location, companyName, industry, website, preferredWorkType } = req.body;

  if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || typeof password !== 'string') {
    return apiResponse(res, 400, false, 'Valid name, email, and password are required');
  }
  if (password.length < 8 || password.length > 128) {
    return apiResponse(res, 400, false, 'Password must be between 8 and 128 characters');
  }

  const normalizedEmail = email.trim().toLowerCase();

  // Check if user already exists
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return apiResponse(res, 400, false, 'A user with this email already exists');
  }

  // Validate role (never allow self-registration as admin)
  if (!['worker', 'employer'].includes(role)) {
    return apiResponse(res, 400, false, 'Role must be either worker or employer');
  }

  // Create user
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    phone: typeof phone === 'string' ? phone.trim() : undefined,
    password,
    role,
    location: typeof location === 'string' ? location.trim() : '',
  });

  // Create role-specific profile
  if (role === 'worker') {
    await WorkerProfile.create({
      userId: user._id,
      preferredWorkType: preferredWorkType || 'remote',
    });
  } else if (role === 'employer') {
    await EmployerProfile.create({
      userId: user._id,
      companyName: companyName || '',
      industry: industry || '',
      website: website || '',
    });
  }

  // Generate tokens
  const accessToken = generateAccessToken(user._id, user.tokenVersion);
  const refreshToken = generateRefreshToken(user._id, user.tokenVersion);

  const userData = {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    location: user.location,
    avatar: user.avatar,
  };

  setAuthCookies(res, accessToken, refreshToken);
  apiResponse(res, 201, true, 'Registration successful', {
    user: userData,
    accessToken,
    refreshToken,
  });
});

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return apiResponse(res, 400, false, 'Please provide email and password');
  }

  const normalizedEmail = email.trim().toLowerCase();

  // Find user with password field included
  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    return apiResponse(res, 401, false, 'Invalid email or password');
  }

  // Check if account is active
  if (!user.isActive) {
    return apiResponse(res, 403, false, 'Your account has been suspended. Please contact support.');
  }

  // Verify password
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return apiResponse(res, 401, false, 'Invalid email or password');
  }

  // Generate tokens
  const accessToken = generateAccessToken(user._id, user.tokenVersion);
  const refreshToken = generateRefreshToken(user._id, user.tokenVersion);

  const userData = {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    location: user.location,
    avatar: user.avatar,
  };

  setAuthCookies(res, accessToken, refreshToken);
  apiResponse(res, 200, true, 'Login successful', {
    user: userData,
    accessToken,
    refreshToken,
  });
});

/**
 * @desc    Get current logged-in user
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  let profile = null;
  if (user.role === 'worker') {
    profile = await WorkerProfile.findOne({ userId: user._id });
  } else if (user.role === 'employer') {
    profile = await EmployerProfile.findOne({ userId: user._id });
  }

  apiResponse(res, 200, true, 'User retrieved', {
    user,
    profile,
  });
});

/**
 * @desc    Refresh access token
 * @route   POST /api/auth/refresh
 * @access  Public
 */
const refreshAccessToken = asyncHandler(async (req, res) => {
  const refreshToken = req.body?.refreshToken || parseCookies(req.headers.cookie)[REFRESH_COOKIE];

  if (!refreshToken || typeof refreshToken !== 'string') {
    return apiResponse(res, 400, false, 'Refresh token is required');
  }

  try {
    const decoded = verifyRefreshToken(refreshToken);
    const user = await User.findById(decoded.id);

    if (!user) {
      return apiResponse(res, 401, false, 'Invalid refresh token');
    }

    if (!user.isActive) {
      return apiResponse(res, 403, false, 'Account has been suspended');
    }

    if ((decoded.tv ?? 0) !== (user.tokenVersion ?? 0)) {
      return apiResponse(res, 401, false, 'Session invalidated. Please sign in again.');
    }

    const newAccessToken = generateAccessToken(user._id, user.tokenVersion);
    const newRefreshToken = generateRefreshToken(user._id, user.tokenVersion);

    setAuthCookies(res, newAccessToken, newRefreshToken);
    apiResponse(res, 200, true, 'Token refreshed', {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    return apiResponse(res, 401, false, 'Invalid or expired refresh token');
  }
});

/**
 * @desc    Forgot password: generate reset token
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (typeof email !== 'string' || !email.trim()) {
    return apiResponse(res, 400, false, 'Please provide a valid email address');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    // Don't reveal if email exists
    return apiResponse(res, 200, true, 'If an account with that email exists, a reset link has been sent');
  }

  // Generate reset token
  const resetToken = crypto.randomBytes(32).toString('hex');
  user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  user.resetPasswordExpire = Date.now() + 30 * 60 * 1000; // 30 minutes
  await user.save({ validateBeforeSave: false });

  const isDevDemo = process.env.NODE_ENV !== 'production' && !isSmtpConfigured();
  if (isSmtpConfigured()) {
    try {
      await sendPasswordResetEmail(normalizedEmail, resetToken);
    } catch (mailErr) {
      console.error('Failed to send reset email:', mailErr.message);
    }
  } else if (isDevDemo) {
    console.log(`Password reset token for ${normalizedEmail}: ${resetToken}`);
  }
  apiResponse(
    res,
    200,
    true,
    'If an account with that email exists, a reset link has been sent',
    isDevDemo ? { devResetToken: resetToken } : null
  );
});

/**
 * @desc    Reset password
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;

  if (typeof token !== 'string' || typeof password !== 'string' || !token.trim() || !password) {
    return apiResponse(res, 400, false, 'Token and new password are required');
  }
  if (password.length < 8 || password.length > 128) {
    return apiResponse(res, 400, false, 'Password must be between 8 and 128 characters');
  }

  const hashedToken = crypto.createHash('sha256').update(token.trim()).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  });

  if (!user) {
    return apiResponse(res, 400, false, 'Invalid or expired reset token');
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();

  apiResponse(res, 200, true, 'Password reset successful. You can now log in.');
});

/**
 * @desc    Get public platform statistics and live featured jobs
 * @route   GET /api/auth/platform-stats
 * @access  Public
 */
const getPlatformStats = asyncHandler(async (req, res) => {
  const Job = require('../models/Job');
  const Skill = require('../models/Skill');

  const [totalWorkers, activeJobs, completedJobs, totalSkills] = await Promise.all([
    User.countDocuments({ role: 'worker', isActive: true }),
    Job.countDocuments({ status: 'open' }),
    Job.countDocuments({ status: 'completed' }),
    Skill.countDocuments({ isActive: true }),
  ]);

  const escrowAgg = await Job.aggregate([
    { $match: { status: 'completed' } },
    { $group: { _id: null, totalVolume: { $sum: '$budget' } } },
  ]);
  const totalVolume = escrowAgg[0]?.totalVolume || 0;

  const featuredJobs = await Job.find({ status: 'open' })
    .populate('requiredSkills.skillId', 'name')
    .select('title budget duration category location workType requiredSkills createdAt')
    .sort({ createdAt: -1 })
    .limit(4);

  apiResponse(res, 200, true, 'Platform statistics retrieved', {
    stats: {
      totalWorkers,
      activeJobs,
      completedJobs,
      totalSkills,
      totalVolume,
    },
    featuredJobs,
  });
});

const getOAuthConfig = (provider, req) => {
  const hostBase = process.env.API_PUBLIC_URL || `${req.protocol}://${req.get('host')}`;
  const redirectUri = `${hostBase.replace(/\/+$/, '')}/api/auth/oauth/${provider}/callback`;
  if (provider === 'google') {
    return {
      configured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      redirectUri,
    };
  }
  if (provider === 'github') {
    return {
      configured: Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET),
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      redirectUri,
    };
  }
  return null;
};

/**
 * @desc    Check configured OAuth login providers
 * @route   GET /api/auth/oauth/providers
 * @access  Public
 */
const getOAuthProviders = asyncHandler(async (req, res) => {
  apiResponse(res, 200, true, 'OAuth provider availability retrieved', {
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    github: Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET),
  });
});

/**
 * @desc    Start Google or GitHub OAuth sign-in
 * @route   GET /api/auth/oauth/:provider
 * @access  Public
 */
const startOAuth = asyncHandler(async (req, res) => {
  const provider = String(req.params.provider || '').toLowerCase();
  const cfg = getOAuthConfig(provider, req);
  if (!cfg) {
    return apiResponse(res, 404, false, 'Unsupported OAuth provider');
  }
  if (!cfg.configured) {
    return apiResponse(res, 503, false, `${provider.toUpperCase()} OAuth is not configured yet.`);
  }

  const jwt = require('jsonwebtoken');
  const requestedRole = req.query.role === 'employer' ? 'employer' : 'worker';
  const state = jwt.sign(
    { nonce: crypto.randomBytes(12).toString('hex'), provider, role: requestedRole },
    process.env.JWT_SECRET,
    { expiresIn: '10m' }
  );

  if (provider === 'google') {
    const params = new URLSearchParams({
      client_id: cfg.clientId,
      redirect_uri: cfg.redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
    });
    return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  }

  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: cfg.redirectUri,
    scope: 'read:user user:email',
    state,
  });
  return res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
});

/**
 * @desc    Handle Google or GitHub OAuth callback and redirect with tokens in URL fragment
 * @route   GET /api/auth/oauth/:provider/callback
 * @access  Public
 */
const handleOAuthCallback = asyncHandler(async (req, res) => {
  const provider = String(req.params.provider || '').toLowerCase();
  const primaryClientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim().replace(/\/+$/, '');
  const redirectError = (msg) => res.redirect(`${primaryClientUrl}/login?oauthError=${encodeURIComponent(msg)}`);

  const cfg = getOAuthConfig(provider, req);
  if (!cfg || !cfg.configured) return redirectError(`${provider} OAuth is not configured`);

  const { code, state } = req.query;
  if (!code || !state) return redirectError('Missing OAuth authorization code or state');

  let statePayload;
  try {
    const jwt = require('jsonwebtoken');
    statePayload = jwt.verify(String(state), process.env.JWT_SECRET);
    if (statePayload.provider !== provider) throw new Error('Provider mismatch');
  } catch {
    return redirectError('Invalid or expired OAuth state');
  }

  let oauthProfile;
  try {
    if (provider === 'google') {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: String(code),
          client_id: cfg.clientId,
          client_secret: cfg.clientSecret,
          redirect_uri: cfg.redirectUri,
          grant_type: 'authorization_code',
        }),
      });
      const tokenData = await tokenRes.json();
      if (!tokenRes.ok || !tokenData.access_token) throw new Error('Google token exchange failed');

      const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const gUser = await userRes.json();
      if (!gUser.email) throw new Error('Google account email unavailable');
      oauthProfile = {
        oauthId: String(gUser.id),
        email: gUser.email.toLowerCase(),
        name: gUser.name || gUser.email.split('@')[0],
        avatar: gUser.picture || '',
      };
    } else {
      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: cfg.clientId,
          client_secret: cfg.clientSecret,
          code: String(code),
          redirect_uri: cfg.redirectUri,
        }),
      });
      const tokenData = await tokenRes.json();
      if (!tokenData.access_token) throw new Error('GitHub token exchange failed');

      const ghHeaders = { Authorization: `Bearer ${tokenData.access_token}`, 'User-Agent': 'SkillHire-OAuth' };
      const [ghUserRes, ghEmailsRes] = await Promise.all([
        fetch('https://api.github.com/user', { headers: ghHeaders }),
        fetch('https://api.github.com/user/emails', { headers: ghHeaders }),
      ]);
      const ghUser = await ghUserRes.json();
      const ghEmails = ghEmailsRes.ok ? await ghEmailsRes.json() : [];
      const primaryEmail = Array.isArray(ghEmails)
        ? ghEmails.find((e) => e.primary && e.verified)?.email || ghEmails[0]?.email
        : null;
      const email = (ghUser.email || primaryEmail || '').toLowerCase();
      if (!email) throw new Error('Verified GitHub email is required');

      oauthProfile = {
        oauthId: String(ghUser.id),
        email,
        name: ghUser.name || ghUser.login,
        avatar: ghUser.avatar_url || '',
        githubLogin: ghUser.login,
        githubStats: {
          username: ghUser.login,
          isVerified: true,
          publicRepos: ghUser.public_repos || 0,
          followers: ghUser.followers || 0,
          syncedAt: new Date(),
        },
      };
    }
  } catch (err) {
    return redirectError(err.message || 'OAuth authentication failed');
  }

  let user = await User.findOne({ email: oauthProfile.email });
  if (user) {
    if (!user.isActive) return redirectError('Your account has been suspended');
    if (user.role === 'admin') return redirectError('Admin accounts must sign in with password');
    if (!user.oauthId) {
      user.oauthId = oauthProfile.oauthId;
      user.isVerified = true;
      if (!user.avatar && oauthProfile.avatar) user.avatar = oauthProfile.avatar;
      await user.save({ validateBeforeSave: false });
    }
  } else {
    const chosenRole = statePayload.role === 'employer' ? 'employer' : 'worker';
    user = await User.create({
      name: oauthProfile.name,
      email: oauthProfile.email,
      role: chosenRole,
      authProvider: provider,
      oauthId: oauthProfile.oauthId,
      avatar: oauthProfile.avatar,
      isVerified: true,
    });
    if (chosenRole === 'worker') {
      await WorkerProfile.create({ userId: user._id });
    } else {
      await EmployerProfile.create({ userId: user._id });
    }
  }

  if (provider === 'github' && user.role === 'worker' && oauthProfile.githubLogin) {
    await WorkerProfile.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          githubUrl: `https://github.com/${oauthProfile.githubLogin}`,
          githubStats: oauthProfile.githubStats,
        },
      },
      { upsert: true }
    );
  }

  const accessToken = generateAccessToken(user._id, user.tokenVersion);
  const refreshToken = generateRefreshToken(user._id, user.tokenVersion);
  setAuthCookies(res, accessToken, refreshToken);
  return res.redirect(`${primaryClientUrl}/auth/callback`);
});

/**
 * @desc    Send 6-digit email verification OTP
 * @route   POST /api/auth/email-verification/send
 * @access  Private
 */
const sendEmailVerificationOtp = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) return apiResponse(res, 404, false, 'User not found');
  if (user.isVerified) {
    return apiResponse(res, 200, true, 'Email is already verified', { isVerified: true });
  }

  const otp = String(crypto.randomInt(100000, 999999));
  const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');
  user.emailVerificationOtp = hashedOtp;
  user.emailVerificationExpire = new Date(Date.now() + 15 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const { sendEmail, isSmtpConfigured } = require('../services/email.service');
  const smtpReady = isSmtpConfigured();
  if (smtpReady) {
    await sendEmail({
      to: user.email,
      subject: 'SkillHire: Verify your email address',
      text: `Your SkillHire verification code is ${otp}. It expires in 15 minutes.`,
      html: `<p>Your SkillHire verification code is:</p><h2 style="letter-spacing:4px">${otp}</h2><p>It expires in 15 minutes.</p>`,
    });
  }

  apiResponse(res, 200, true, smtpReady ? 'Verification code sent to your email.' : 'Verification code generated (SMTP not configured; dev preview code included).', {
    sent: smtpReady,
    ...(process.env.NODE_ENV !== 'production' && !smtpReady ? { devOtp: otp } : {}),
  });
});

/**
 * @desc    Verify email using 6-digit OTP
 * @route   POST /api/auth/email-verification/confirm
 * @access  Private
 */
const confirmEmailVerificationOtp = asyncHandler(async (req, res) => {
  const { otp } = req.body;
  if (!otp || !/^\d{6}$/.test(String(otp).trim())) {
    return apiResponse(res, 400, false, 'Please enter a valid 6-digit verification code');
  }

  const hashedOtp = crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
  const user = await User.findOne({
    _id: req.user._id,
    emailVerificationOtp: hashedOtp,
    emailVerificationExpire: { $gt: Date.now() },
  });

  if (!user) {
    return apiResponse(res, 400, false, 'Invalid or expired verification code');
  }

  user.isVerified = true;
  user.emailVerificationOtp = undefined;
  user.emailVerificationExpire = undefined;
  await user.save({ validateBeforeSave: false });

  apiResponse(res, 200, true, 'Email verified successfully', { isVerified: true });
});

/**
 * @desc    Change password for authenticated user
 * @route   POST /api/auth/change-password
 * @access  Private
 */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
    return apiResponse(res, 400, false, 'New password must be between 8 and 128 characters');
  }
  const user = await User.findById(req.user._id).select('+password');
  if (!user) return apiResponse(res, 404, false, 'User not found');

  if (user.authProvider === 'local') {
    if (!currentPassword) {
      return apiResponse(res, 400, false, 'Current password is required');
    }
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return apiResponse(res, 400, false, 'Current password is incorrect');
    }
  }
  user.password = newPassword;
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();
  apiResponse(res, 200, true, 'Password updated successfully');
});

/**
 * @desc    Deactivate own account
 * @route   POST /api/auth/deactivate-account
 * @access  Private
 */
const deactivateAccount = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) return apiResponse(res, 404, false, 'User not found');
  if (user.role === 'admin') {
    return apiResponse(res, 400, false, 'Administrator accounts cannot self-deactivate');
  }
  user.isActive = false;
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save({ validateBeforeSave: false });
  clearAuthCookies(res);
  apiResponse(res, 200, true, 'Account deactivated');
});

const logout = asyncHandler(async (_req, res) => {
  clearAuthCookies(res);
  apiResponse(res, 200, true, 'Logged out');
});

module.exports = {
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
};

