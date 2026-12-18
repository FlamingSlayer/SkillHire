const EmployerProfile = require('../models/EmployerProfile');
const User = require('../models/User');
const Job = require('../models/Job');
const { asyncHandler, apiResponse, sanitizeHttpUrl } = require('../utils/helpers');

const getMyProfile = asyncHandler(async (req, res) => {
  const profile = await EmployerProfile.findOne({ userId: req.user._id });
  const jobsPosted = await Job.countDocuments({ employerId: req.user._id });
  const jobsCompleted = await Job.countDocuments({ employerId: req.user._id, status: 'completed' });

  apiResponse(res, 200, true, 'Profile retrieved', {
    user: req.user,
    profile,
    stats: { jobsPosted, jobsCompleted },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { companyName, description, industry, website, companySize, name, location } = req.body;

  const cleanWebsite = website !== undefined ? sanitizeHttpUrl(website) : undefined;
  if (cleanWebsite === null) {
    return apiResponse(res, 400, false, 'Company website must be a valid http:// or https:// URL');
  }

  if (name !== undefined || location !== undefined) {
    await User.findByIdAndUpdate(req.user._id, {
      ...(name !== undefined && { name }),
      ...(location !== undefined && { location }),
    });
  }

  const profile = await EmployerProfile.findOneAndUpdate(
    { userId: req.user._id },
    {
      ...(companyName !== undefined && { companyName }),
      ...(description !== undefined && { description }),
      ...(industry !== undefined && { industry }),
      ...(cleanWebsite !== undefined && { website: cleanWebsite }),
      ...(companySize !== undefined && { companySize }),
    },
    { new: true, runValidators: true, upsert: true }
  );

  const user = await User.findById(req.user._id);
  apiResponse(res, 200, true, 'Profile updated', { user, profile });
});

const getEmployerById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user || user.role !== 'employer') {
    return apiResponse(res, 404, false, 'Employer not found');
  }

  const profile = await EmployerProfile.findOne({ userId: req.params.id });
  const jobsPosted = await Job.countDocuments({ employerId: req.params.id });
  const jobsCompleted = await Job.countDocuments({ employerId: req.params.id, status: 'completed' });

  apiResponse(res, 200, true, 'Employer profile retrieved', {
    user: { _id: user._id, name: user.name, avatar: user.avatar, location: user.location },
    profile,
    stats: { jobsPosted, jobsCompleted },
  });
});

module.exports = { getMyProfile, updateProfile, getEmployerById };
