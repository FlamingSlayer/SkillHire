const express = require('express');
const router = express.Router();
const { getMyProfile, updateProfile, getEmployerById } = require('../controllers/employer.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.get('/profile', protect, authorize('employer'), getMyProfile);
router.put('/profile', protect, authorize('employer'), updateProfile);
router.get('/:id', protect, getEmployerById);

module.exports = router;
