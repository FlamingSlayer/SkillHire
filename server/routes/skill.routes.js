const express = require('express');
const router = express.Router();
const { getAllSkills, createSkill, updateSkill, deleteSkill, addWorkerSkill, updateWorkerSkill, removeWorkerSkill, getMySkills, getSkillDecayAlerts } = require('../controllers/skill.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.get('/', protect, getAllSkills);
router.post('/', protect, authorize('admin'), createSkill);
router.put('/:id', protect, authorize('admin'), updateSkill);
router.delete('/:id', protect, authorize('admin'), deleteSkill);

// Worker skill routes
router.get('/my-skills', protect, authorize('worker'), getMySkills);
router.get('/decay-alerts', protect, authorize('worker'), getSkillDecayAlerts);
router.post('/worker', protect, authorize('worker'), addWorkerSkill);
router.put('/worker/:id', protect, authorize('worker'), updateWorkerSkill);
router.delete('/worker/:id', protect, authorize('worker'), removeWorkerSkill);

module.exports = router;
