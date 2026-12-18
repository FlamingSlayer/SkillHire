const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { getOrCreateContractByJob, acceptContract } = require('../controllers/contract.controller');

router.use(protect);
router.get('/job/:jobId', getOrCreateContractByJob);
router.post('/job/:jobId/accept', acceptContract);

module.exports = router;
