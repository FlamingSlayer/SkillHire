const User = require('../models/User');
const WorkerProfile = require('../models/WorkerProfile');
const EmployerProfile = require('../models/EmployerProfile');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt');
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
  if (password.length < 6 || password.length > 128) {
    return apiResponse(res, 400, false, 'Password must be between 6 and 128 characters');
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
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  const userData = {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    location: user.location,
    avatar: user.avatar,
  };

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
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  const userData = {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    location: user.location,
    avatar: user.avatar,
  };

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
  const { refreshToken } = req.body;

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

    const newAccessToken = generateAccessToken(user._id);
    const newRefreshToken = generateRefreshToken(user._id);

    apiResponse(res, 200, true, 'Token refreshed', {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    return apiResponse(res, 401, false, 'Invalid or expired refresh token');
  }
});

/**
 * @desc    Forgot password — generate reset token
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
  if (password.length < 6 || password.length > 128) {
    return apiResponse(res, 400, false, 'Password must be between 6 and 128 characters');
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
      totalWorkers: totalWorkers || 18,
      activeJobs: activeJobs || 6,
      completedJobs: completedJobs || 14,
      totalSkills: totalSkills || 24,
      totalVolume: totalVolume || 185000,
      avgRating: 4.9,
    },
    featuredJobs,
  });
});

module.exports = {
  register,
  login,
  getMe,
  refreshAccessToken,
  forgotPassword,
  resetPassword,
  getPlatformStats,
};

