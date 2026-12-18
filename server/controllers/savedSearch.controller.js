const SavedSearch = require('../models/SavedSearch');
const { createNotification } = require('../services/notification.service');
const { asyncHandler, apiResponse } = require('../utils/helpers');

const getSavedSearches = asyncHandler(async (req, res) => {
  const searches = await SavedSearch.find({ userId: req.user._id }).sort({ createdAt: -1 });
  apiResponse(res, 200, true, 'Saved searches retrieved', { savedSearches: searches });
});

const createSavedSearch = asyncHandler(async (req, res) => {
  const { name, query = '', category = '', workType = '', minBudget = 0, maxBudget = null } = req.body;
  if (!name || typeof name !== 'string' || !name.trim()) {
    return apiResponse(res, 400, false, 'Alert name is required');
  }
  const count = await SavedSearch.countDocuments({ userId: req.user._id });
  if (count >= 15) {
    return apiResponse(res, 400, false, 'You can save up to 15 search alerts');
  }

  const savedSearch = await SavedSearch.create({
    userId: req.user._id,
    name: name.trim().slice(0, 80),
    query: String(query || '').trim().slice(0, 120),
    category: String(category || '').trim().slice(0, 80),
    workType: ['remote', 'onsite', 'hybrid'].includes(workType) ? workType : '',
    minBudget: Math.max(0, Number(minBudget) || 0),
    maxBudget: maxBudget ? Math.max(0, Number(maxBudget)) : null,
  });

  apiResponse(res, 201, true, 'Search alert saved', { savedSearch });
});

const deleteSavedSearch = asyncHandler(async (req, res) => {
  const deleted = await SavedSearch.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!deleted) {
    return apiResponse(res, 404, false, 'Saved search not found');
  }
  apiResponse(res, 200, true, 'Search alert deleted');
});

// Trigger matching saved-search alerts asynchronously when a new job is published
const notifyMatchingSavedSearches = async (job) => {
  if (!job || !job.title) return 0;
  const alerts = await SavedSearch.find({ isActive: true });
  const titleDesc = `${job.title} ${job.description || ''} ${job.category || ''}`.toLowerCase();
  let notified = 0;

  for (const alert of alerts) {
    if (String(alert.userId) === String(job.employerId)) continue;
    if (alert.workType && job.workType && alert.workType !== job.workType) continue;
    if (alert.category && job.category && !job.category.toLowerCase().includes(alert.category.toLowerCase())) continue;
    if (alert.minBudget && (job.budget || 0) < alert.minBudget) continue;
    if (alert.maxBudget && (job.budget || 0) > alert.maxBudget) continue;
    if (alert.query && !titleDesc.includes(alert.query.toLowerCase())) continue;

    await createNotification(
      alert.userId,
      'job_alert',
      `New match for "${alert.name}"`,
      `${job.title} — ₹${Number(job.budget || 0).toLocaleString()} (${job.workType || 'remote'})`,
      'job',
      job._id
    );
    alert.lastMatchedAt = new Date();
    await alert.save();
    notified += 1;
  }
  return notified;
};

module.exports = {
  getSavedSearches,
  createSavedSearch,
  deleteSavedSearch,
  notifyMatchingSavedSearches,
};
