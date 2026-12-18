const Portfolio = require('../models/Portfolio');
const { asyncHandler, apiResponse, sanitizeHttpUrl } = require('../utils/helpers');

const ALLOWED_PORTFOLIO_FIELDS = [
  'title', 'description', 'problem', 'solution', 'outcome', 'category', 'technologies', 'skills', 'liveUrl',
  'githubUrl', 'imageUrl', 'screenshots', 'highlights', 'completedDate', 'isPublic',
];

// Create portfolio project
const createProject = asyncHandler(async (req, res) => {
  const payload = { workerId: req.user._id };
  ALLOWED_PORTFOLIO_FIELDS.forEach((field) => {
    if (req.body[field] !== undefined) payload[field] = req.body[field];
  });

  for (const urlField of ['liveUrl', 'githubUrl', 'imageUrl']) {
    if (payload[urlField] !== undefined) {
      const clean = sanitizeHttpUrl(payload[urlField]);
      if (clean === null) {
        return apiResponse(res, 400, false, `Invalid URL format for ${urlField}`);
      }
      payload[urlField] = clean;
    }
  }

  const project = await Portfolio.create(payload);
  apiResponse(res, 201, true, 'Portfolio project created', { project });
});

// Get my portfolio
const getMyPortfolio = asyncHandler(async (req, res) => {
  const projects = await Portfolio.find({ workerId: req.user._id }).sort({ createdAt: -1 });
  apiResponse(res, 200, true, 'Portfolio retrieved', { projects });
});

// Get worker's public portfolio
const getWorkerPortfolio = asyncHandler(async (req, res) => {
  const projects = await Portfolio.find({
    workerId: req.params.workerId,
    isPublic: true,
  }).sort({ createdAt: -1 });
  apiResponse(res, 200, true, 'Portfolio retrieved', { projects });
});

// Update portfolio project
const updateProject = asyncHandler(async (req, res) => {
  const project = await Portfolio.findOne({ _id: req.params.id, workerId: req.user._id });
  if (!project) return apiResponse(res, 404, false, 'Project not found');

  const allowedFields = [
    'title', 'description', 'problem', 'solution', 'outcome', 'category', 'technologies', 'skills', 'liveUrl',
    'githubUrl', 'imageUrl', 'screenshots', 'highlights', 'completedDate', 'isPublic',
  ];
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      if (['liveUrl', 'githubUrl', 'imageUrl'].includes(field)) {
        const clean = sanitizeHttpUrl(req.body[field]);
        if (clean === null) {
          return apiResponse(res, 400, false, `Invalid URL format for ${field}`);
        }
        project[field] = clean;
      } else {
        project[field] = req.body[field];
      }
    }
  }
  await project.save();
  apiResponse(res, 200, true, 'Project updated', { project });
});

// Delete portfolio project
const deleteProject = asyncHandler(async (req, res) => {
  const project = await Portfolio.findOneAndDelete({ _id: req.params.id, workerId: req.user._id });
  if (!project) return apiResponse(res, 404, false, 'Project not found');
  apiResponse(res, 200, true, 'Project deleted');
});

module.exports = { createProject, getMyPortfolio, getWorkerPortfolio, updateProject, deleteProject };
