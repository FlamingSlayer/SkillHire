const Bookmark = require('../models/Bookmark');
const Job = require('../models/Job');
const { asyncHandler, apiResponse, paginate } = require('../utils/helpers');

// Toggle bookmark (add/remove)
const toggleBookmark = asyncHandler(async (req, res) => {
  const { jobId } = req.body;

  const existing = await Bookmark.findOne({ userId: req.user._id, jobId });

  if (existing) {
    await Bookmark.findByIdAndDelete(existing._id);
    apiResponse(res, 200, true, 'Bookmark removed', { bookmarked: false });
  } else {
    // Verify job exists
    const job = await Job.findById(jobId);
    if (!job) return apiResponse(res, 404, false, 'Job not found');

    await Bookmark.create({ userId: req.user._id, jobId });
    apiResponse(res, 201, true, 'Job bookmarked', { bookmarked: true });
  }
});

// Get my bookmarks
const getMyBookmarks = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const { skip, limit: lim } = paginate(page, limit);

  const bookmarks = await Bookmark.find({ userId: req.user._id })
    .populate({
      path: 'jobId',
      populate: [
        { path: 'requiredSkills.skillId' },
        { path: 'employerId', select: 'name avatar' },
      ],
    })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(lim);

  const total = await Bookmark.countDocuments({ userId: req.user._id });

  // Filter out bookmarks where job was deleted
  const validBookmarks = bookmarks.filter((b) => b.jobId);

  apiResponse(res, 200, true, 'Bookmarks retrieved', {
    bookmarks: validBookmarks,
    pagination: { page: parseInt(page) || 1, limit: lim, total, pages: Math.ceil(total / lim) },
  });
});

// Check if a job is bookmarked
const isBookmarked = asyncHandler(async (req, res) => {
  const bookmark = await Bookmark.findOne({
    userId: req.user._id,
    jobId: req.params.jobId,
  });
  apiResponse(res, 200, true, 'Bookmark status', { bookmarked: !!bookmark });
});

// Get bookmarked job IDs (for bulk check)
const getBookmarkedIds = asyncHandler(async (req, res) => {
  const bookmarks = await Bookmark.find({ userId: req.user._id }).select('jobId');
  const ids = bookmarks.map((b) => b.jobId.toString());
  apiResponse(res, 200, true, 'Bookmarked IDs', { ids });
});

module.exports = { toggleBookmark, getMyBookmarks, isBookmarked, getBookmarkedIds };
