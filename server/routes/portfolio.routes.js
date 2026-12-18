const express = require('express');
const router = express.Router();
const { createProject, getMyPortfolio, getWorkerPortfolio, updateProject, deleteProject } = require('../controllers/portfolio.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.post('/', protect, authorize('worker'), createProject);
router.get('/my-projects', protect, authorize('worker'), getMyPortfolio);
router.get('/worker/:workerId', protect, getWorkerPortfolio);
router.put('/:id', protect, authorize('worker'), updateProject);
router.delete('/:id', protect, authorize('worker'), deleteProject);

module.exports = router;
