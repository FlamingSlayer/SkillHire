const Endorsement = require('../models/Endorsement');
const WorkerSkill = require('../models/WorkerSkill');
const { asyncHandler, apiResponse } = require('../utils/helpers');
const { createNotification } = require('../services/notification.service');

// Endorse a worker's skill
const endorseSkill = asyncHandler(async (req, res) => {
  const { workerId, skillId, comment } = req.body;

  if (workerId === req.user._id.toString()) {
    return apiResponse(res, 400, false, 'You cannot endorse your own skills');
  }

  // Verify the worker has this skill
  const workerSkill = await WorkerSkill.findOne({ workerId, skillId });
  if (!workerSkill) {
    return apiResponse(res, 400, false, 'Worker does not have this skill');
  }

  // Check if already endorsed
  const existing = await Endorsement.findOne({
    workerId,
    endorserId: req.user._id,
    skillId,
  });

  if (existing) {
    return apiResponse(res, 400, false, 'You have already endorsed this skill');
  }

  const endorsement = await Endorsement.create({
    workerId,
    endorserId: req.user._id,
    skillId,
    comment,
  });

  // Notify worker
  await createNotification(
    workerId,
    'endorsement-received',
    'Skill Endorsed!',
    `${req.user.name} endorsed your skill`,
    'endorsement',
    endorsement._id
  );

  const populated = await Endorsement.findById(endorsement._id)
    .populate('endorserId', 'name avatar role')
    .populate('skillId', 'name category');

  apiResponse(res, 201, true, 'Skill endorsed successfully', { endorsement: populated });
});

// Remove endorsement
const removeEndorsement = asyncHandler(async (req, res) => {
  const endorsement = await Endorsement.findOneAndDelete({
    _id: req.params.id,
    endorserId: req.user._id,
  });

  if (!endorsement) return apiResponse(res, 404, false, 'Endorsement not found');
  apiResponse(res, 200, true, 'Endorsement removed');
});

// Get endorsements for a worker
const getWorkerEndorsements = asyncHandler(async (req, res) => {
  const endorsements = await Endorsement.find({ workerId: req.params.workerId })
    .populate('endorserId', 'name avatar role')
    .populate('skillId', 'name category')
    .sort({ createdAt: -1 });

  // Group by skill
  const grouped = {};
  endorsements.forEach((e) => {
    if (!e.skillId || !e.skillId._id) return;
    const key = e.skillId._id.toString();
    if (!grouped[key]) {
      grouped[key] = {
        skill: e.skillId,
        endorsements: [],
        count: 0,
      };
    }
    grouped[key].endorsements.push({
      _id: e._id,
      endorser: e.endorserId,
      comment: e.comment,
      createdAt: e.createdAt,
    });
    grouped[key].count++;
  });

  apiResponse(res, 200, true, 'Endorsements retrieved', {
    endorsements: Object.values(grouped),
    totalCount: endorsements.length,
  });
});

module.exports = { endorseSkill, removeEndorsement, getWorkerEndorsements };
