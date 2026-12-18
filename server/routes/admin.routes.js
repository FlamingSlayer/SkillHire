const express = require('express');
const router = express.Router();
const { getStats, getUsers, suspendUser, activateUser, getReports, handleReport, deleteFeedback, getAllJobs, deleteJob } = require('../controllers/admin.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.use(protect, authorize('admin'));

router.get('/stats', getStats);
router.get('/users', getUsers);
router.put('/users/:id/suspend', suspendUser);
router.put('/users/:id/activate', activateUser);
router.get('/jobs', getAllJobs);
router.delete('/jobs/:id', deleteJob);
router.get('/reports', getReports);
router.put('/reports/:id', handleReport);
router.delete('/feedback/:id', deleteFeedback);

module.exports = router;
