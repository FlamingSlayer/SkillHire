const express = require('express');
const router = express.Router();
const { raiseDispute, getMyDisputes, getAllDisputes, resolveDispute } = require('../controllers/dispute.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.post('/', protect, raiseDispute);
router.get('/my-disputes', protect, getMyDisputes);
router.get('/all', protect, authorize('admin'), getAllDisputes);
router.put('/:id/resolve', protect, authorize('admin'), resolveDispute);

module.exports = router;
