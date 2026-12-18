const express = require('express');
const router = express.Router();
const { getLeaderboard, getRecommendations, getSkillGapAnalysis } = require('../controllers/leaderboard.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.get('/', protect, getLeaderboard);
router.get('/recommendations', protect, authorize('worker'), getRecommendations);
router.get('/skill-gap', protect, authorize('worker'), getSkillGapAnalysis);

module.exports = router;
