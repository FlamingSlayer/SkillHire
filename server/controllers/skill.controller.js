const Skill = require('../models/Skill');
const WorkerSkill = require('../models/WorkerSkill');
const { asyncHandler, apiResponse } = require('../utils/helpers');

// Get all skills grouped by category
const getAllSkills = asyncHandler(async (req, res) => {
  const skills = await Skill.find({ isActive: true }).sort({ category: 1, name: 1 });
  
  // Group by category
  const grouped = skills.reduce((acc, skill) => {
    if (!acc[skill.category]) acc[skill.category] = [];
    acc[skill.category].push(skill);
    return acc;
  }, {});

  apiResponse(res, 200, true, 'Skills retrieved', { skills, grouped });
});

// Admin: Create skill
const createSkill = asyncHandler(async (req, res) => {
  const { name, category, description } = req.body;
  if (!name || !name.trim()) {
    return apiResponse(res, 400, false, 'Skill name is required');
  }
  const escapedName = name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const existing = await Skill.findOne({ name: { $regex: new RegExp(`^${escapedName}$`, 'i') } });
  if (existing) return apiResponse(res, 400, false, 'Skill already exists');
  const skill = await Skill.create({ name: name.trim(), category, description });
  apiResponse(res, 201, true, 'Skill created', { skill });
});

// Admin: Update skill
const updateSkill = asyncHandler(async (req, res) => {
  const allowed = {};
  ['name', 'category', 'description', 'isActive'].forEach((field) => {
    if (req.body[field] !== undefined) allowed[field] = req.body[field];
  });
  const skill = await Skill.findByIdAndUpdate(req.params.id, allowed, { returnDocument: 'after', runValidators: true });
  if (!skill) return apiResponse(res, 404, false, 'Skill not found');
  apiResponse(res, 200, true, 'Skill updated', { skill });
});

// Admin: Delete (deactivate) skill
const deleteSkill = asyncHandler(async (req, res) => {
  const skill = await Skill.findByIdAndUpdate(req.params.id, { isActive: false }, { returnDocument: 'after' });
  if (!skill) return apiResponse(res, 404, false, 'Skill not found');
  apiResponse(res, 200, true, 'Skill deactivated');
});

// Worker: Add skill to profile
const addWorkerSkill = asyncHandler(async (req, res) => {
  const { skillId, proficiencyLevel } = req.body;
  const skill = await Skill.findById(skillId);
  if (!skill) return apiResponse(res, 404, false, 'Skill not found');

  const existing = await WorkerSkill.findOne({ workerId: req.user._id, skillId });
  if (existing) return apiResponse(res, 400, false, 'Skill already added');

  const workerSkill = await WorkerSkill.create({
    workerId: req.user._id,
    skillId,
    proficiencyLevel: proficiencyLevel || 'beginner',
    selfDeclared: true,
  });

  await workerSkill.populate('skillId');
  apiResponse(res, 201, true, 'Skill added to profile', { workerSkill });
});

// Worker: Update skill level
const updateWorkerSkill = asyncHandler(async (req, res) => {
  const { proficiencyLevel } = req.body;
  const workerSkill = await WorkerSkill.findOneAndUpdate(
    { _id: req.params.id, workerId: req.user._id },
    { proficiencyLevel },
    { returnDocument: 'after', runValidators: true }
  ).populate('skillId');

  if (!workerSkill) return apiResponse(res, 404, false, 'Skill not found in your profile');
  apiResponse(res, 200, true, 'Skill level updated', { workerSkill });
});

// Worker: Remove skill
const removeWorkerSkill = asyncHandler(async (req, res) => {
  const result = await WorkerSkill.findOneAndDelete({ _id: req.params.id, workerId: req.user._id });
  if (!result) return apiResponse(res, 404, false, 'Skill not found in your profile');
  apiResponse(res, 200, true, 'Skill removed from profile');
});

// Worker: Get my skills
const getMySkills = asyncHandler(async (req, res) => {
  const skills = await WorkerSkill.find({ workerId: req.user._id }).populate('skillId');
  apiResponse(res, 200, true, 'Skills retrieved', { skills });
});

// Skill decay alerts for worker
const getSkillDecayAlerts = asyncHandler(async (req, res) => {
  const WorkerSkill = require('../models/WorkerSkill');
  const Notification = require('../models/Notification');
  const { createNotification } = require('../services/notification.service');

  const skills = await WorkerSkill.find({ workerId: req.user._id }).populate('skillId', 'name category');
  const now = Date.now();
  const alerts = [];

  for (const ws of skills) {
    const lastRef = ws.lastVerifiedAt || ws.updatedAt || ws.createdAt;
    if (!lastRef) continue;
    const daysInactive = Math.floor((now - new Date(lastRef).getTime()) / (1000 * 60 * 60 * 24));
    if (daysInactive >= 45 || (ws.verified && ws.score !== undefined && ws.score < 70)) {
      const severity = daysInactive >= 90 ? 'urgent' : 'warning';
      const skillName = ws.skillId?.name || 'Skill';
      alerts.push({
        workerSkillId: ws._id,
        skillId: ws.skillId?._id,
        skillName,
        daysInactive,
        verified: Boolean(ws.verified),
        severity,
        message: severity === 'urgent'
          ? `${skillName} hasn't been re-verified in ${daysInactive} days. Retake an assessment to prevent score decay.`
          : `${skillName} was last verified ${daysInactive} days ago. Refresh it soon to keep top ranking.`,
      });
    }
  }

  // Create at most one reminder notification per urgent skill per 7 days
  for (const alert of alerts.filter((a) => a.severity === 'urgent').slice(0, 3)) {
    const recent = await Notification.findOne({
      userId: req.user._id,
      type: 'skill-decay-alert',
      relatedId: alert.workerSkillId,
      createdAt: { $gte: new Date(now - 7 * 24 * 60 * 60 * 1000) },
    });
    if (!recent) {
      await createNotification(
        req.user._id,
        'skill-decay-alert',
        `Re-verify ${alert.skillName}`,
        alert.message,
        'skill',
        alert.workerSkillId
      );
    }
  }

  apiResponse(res, 200, true, 'Skill decay alerts retrieved', { alerts });
});

module.exports = {
  getAllSkills, createSkill, updateSkill, deleteSkill,
  addWorkerSkill, updateWorkerSkill, removeWorkerSkill, getMySkills, getSkillDecayAlerts,
};
