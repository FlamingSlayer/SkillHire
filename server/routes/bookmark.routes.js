const express = require('express');
const router = express.Router();
const { toggleBookmark, getMyBookmarks, isBookmarked, getBookmarkedIds } = require('../controllers/bookmark.controller');
const { protect } = require('../middleware/auth.middleware');

router.post('/toggle', protect, toggleBookmark);
router.get('/my-bookmarks', protect, getMyBookmarks);
router.get('/ids', protect, getBookmarkedIds);
router.get('/:jobId', protect, isBookmarked);

module.exports = router;
