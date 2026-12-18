const express = require('express');
const router = express.Router();
const { endorseSkill, removeEndorsement, getWorkerEndorsements } = require('../controllers/endorsement.controller');
const { protect } = require('../middleware/auth.middleware');

router.post('/', protect, endorseSkill);
router.delete('/:id', protect, removeEndorsement);
router.get('/worker/:workerId', protect, getWorkerEndorsements);

module.exports = router;
