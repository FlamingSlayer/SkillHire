const express = require('express');
const router = express.Router();
const { raiseDispute, getMyDisputes, getAllDisputes, resolveDispute, getDisputeEvidence } = require('../controllers/dispute.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.post('/', protect, raiseDispute);
router.get('/my-disputes', protect, getMyDisputes);
router.get('/all', protect, authorize('admin'), getAllDisputes);
router.get('/:id/evidence', protect, authorize('admin'), getDisputeEvidence);
router.put('/:id/resolve', protect, authorize('admin'), resolveDispute);

module.exports = router;
