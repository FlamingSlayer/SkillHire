const Job = require('../models/Job');
const Application = require('../models/Application');
const JobAssignment = require('../models/JobAssignment');
const Skill = require('../models/Skill');
const EmployerProfile = require('../models/EmployerProfile');
const { asyncHandler, apiResponse, paginate, escapeRegex } = require('../utils/helpers');
const { getRecommendedJobsForWorker } = require('../services/matching.service');
const { createNotification } = require('../services/notification.service');
const { holdEscrow, refundEscrow } = require('../services/escrow.service');

// Employer: Post a job
const createJob = asyncHandler(async (req, res) => {
  const {
    title, description, requiredSkills, category, type,
    workType, location, budget, duration, estimatedHours,
    deadline, workersNeeded, visibility, assessmentId, milestones,
  } = req.body;

  if (!title || typeof title !== 'string' || !description || typeof description !== 'string') {
    return apiResponse(res, 400, false, 'Job title and description are required');
  }
  const numericBudget = Number(budget);
  if (!Number.isFinite(numericBudget) || numericBudget <= 0) {
    return apiResponse(res, 400, false, 'Valid positive budget is required');
  }

  let parsedMilestones = [];
  if (Array.isArray(milestones) && milestones.length > 0) {
    if (milestones.length > 5) {
      return apiResponse(res, 400, false, 'A job can have at most 5 escrow milestones');
    }
    const clean = milestones.map((m, idx) => ({
      title: String(m?.title || `Milestone ${idx + 1}`).trim().slice(0, 120),
      percentage: Number(m?.percentage),
    }));
    const totalPct = clean.reduce((sum, m) => sum + (Number.isFinite(m.percentage) ? m.percentage : 0), 0);
    if (Math.round(totalPct) !== 100 || clean.some((m) => !Number.isFinite(m.percentage) || m.percentage <= 0)) {
      return apiResponse(res, 400, false, 'Milestone percentages must be positive numbers summing to 100%');
    }

    let allocated = 0;
    parsedMilestones = clean.map((m, idx) => {
      const amount =
        idx === clean.length - 1
          ? Math.max(1, numericBudget - allocated)
          : Math.max(1, Math.round((numericBudget * m.percentage) / 100));
      allocated += amount;
      return { ...m, amount, status: 'pending' };
    });
  }

  const jobData = {
    employerId: req.user._id,
    title: title.trim(),
    description: description.trim(),
    requiredSkills: Array.isArray(requiredSkills) ? requiredSkills : [],
    ...(category && { category }),
    ...(type && { type }),
    ...(workType && { workType }),
    ...(location !== undefined && { location }),
    budget: numericBudget,
    ...(duration && { duration }),
    ...(estimatedHours !== undefined && { estimatedHours: Math.max(0, Number(estimatedHours) || 0) }),
    ...(deadline && { deadline }),
    ...(workersNeeded !== undefined && { workersNeeded: Math.max(1, parseInt(workersNeeded, 10) || 1) }),
    ...(visibility && { visibility }),
    ...(assessmentId && { assessmentId }),
    ...(req.body.requireVerifiedSkills !== undefined && { requireVerifiedSkills: Boolean(req.body.requireVerifiedSkills) }),
    ...(parsedMilestones.length > 0 && { milestones: parsedMilestones }),
    ...(req.body.billingType && ['fixed', 'hourly'].includes(req.body.billingType) && { billingType: req.body.billingType }),
    ...(req.body.hourlyRate !== undefined && { hourlyRate: Math.max(0, Number(req.body.hourlyRate) || 0) }),
    ...(req.body.weeklyHourCap !== undefined && { weeklyHourCap: Math.max(0, Number(req.body.weeklyHourCap) || 0) }),
    ...(req.body.maxRevisions !== undefined && { maxRevisions: Math.max(0, Math.min(20, Number(req.body.maxRevisions) || 2)) }),
    ...(Array.isArray(req.body.attachments) && {
      attachments: req.body.attachments
        .filter((a) => a && typeof a.url === 'string' && (a.url.startsWith('/api/uploads/') || /^https?:\/\//i.test(a.url)))
        .slice(0, 5)
        .map((a) => ({
          url: a.url,
          originalName: String(a.originalName || 'spec-file').slice(0, 120),
          mimeType: String(a.mimeType || 'application/octet-stream').slice(0, 80),
          size: Number(a.size) || 0,
        })),
    }),
  };
  const job = await Job.create(jobData);

  // Update employer stats
  await EmployerProfile.findOneAndUpdate(
    { userId: req.user._id },
    { $inc: { totalJobsPosted: 1 } }
  );

  // Fire-and-forget saved search alert notifications
  const { notifyMatchingSavedSearches } = require('./savedSearch.controller');
  notifyMatchingSavedSearches(job).catch(() => {});

  apiResponse(res, 201, true, 'Job posted successfully', { job });
});

// Browse/search jobs
const getJobs = asyncHandler(async (req, res) => {
  const { skill, type, minBudget, maxBudget, workType, location, status, search, page, limit, sort } = req.query;
  const { skip, limit: lim } = paginate(page, limit);

  let query = { status: status || 'open', visibility: 'public' };

  if (skill && typeof skill === 'string') {
    const mongoose = require('mongoose');
    if (mongoose.Types.ObjectId.isValid(skill)) {
      query['requiredSkills.skillId'] = skill;
    } else {
      const escaped = escapeRegex(skill);
      const matchingSkills = await Skill.find({ name: { $regex: escaped, $options: 'i' } }).select('_id');
      query['requiredSkills.skillId'] = { $in: matchingSkills.map((s) => s._id) };
    }
  }
  if (type && typeof type === 'string') query.type = type;
  if (workType && typeof workType === 'string') query.workType = workType;
  if (location && typeof location === 'string') {
    query.location = { $regex: escapeRegex(location), $options: 'i' };
  }
  const minB = minBudget !== undefined ? Number(minBudget) : NaN;
  const maxB = maxBudget !== undefined ? Number(maxBudget) : NaN;
  if (Number.isFinite(minB) || Number.isFinite(maxB)) {
    query.budget = {};
    if (Number.isFinite(minB)) query.budget.$gte = minB;
    if (Number.isFinite(maxB)) query.budget.$lte = maxB;
  }
  if (search && typeof search === 'string') {
    const safeSearch = escapeRegex(search);
    if (safeSearch) {
      query.$or = [
        { title: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } },
      ];
    }
  }

  let sortObj = { createdAt: -1 };
  if (sort === 'budget-high') sortObj = { budget: -1 };
  if (sort === 'budget-low') sortObj = { budget: 1 };
  if (sort === 'deadline') sortObj = { deadline: 1 };

  const jobs = await Job.find(query)
    .populate('requiredSkills.skillId')
    .populate('employerId', 'name avatar')
    .sort(sortObj)
    .skip(skip)
    .limit(lim);

  const total = await Job.countDocuments(query);

  // If worker, add match scores
  let enrichedJobs = jobs;
  if (req.user.role === 'worker') {
    const recommended = await getRecommendedJobsForWorker(req.user._id, jobs);
    const scoreMap = {};
    recommended.forEach((r) => {
      scoreMap[r.job._id.toString()] = {
        totalScore: r.totalScore,
        breakdown: r.breakdown,
        matchedSkillCount: r.matchedSkillCount,
        totalRequiredSkills: r.totalRequiredSkills,
      };
    });
    enrichedJobs = jobs.map((job) => ({
      ...job.toObject(),
      matchInfo: scoreMap[job._id.toString()] || { totalScore: 0, breakdown: {} },
    }));
    // Sort by match score if worker
    if (!sort || sort === 'match') {
      enrichedJobs.sort((a, b) => (b.matchInfo?.totalScore || 0) - (a.matchInfo?.totalScore || 0));
    }
  }

  apiResponse(res, 200, true, 'Jobs retrieved', {
    jobs: enrichedJobs,
    pagination: { page: parseInt(page) || 1, limit: lim, total, pages: Math.ceil(total / lim) },
  });
});

// Get single job details
const getJobById = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id)
    .populate('requiredSkills.skillId')
    .populate('employerId', 'name avatar location')
    .populate('assessmentId');

  if (!job) return apiResponse(res, 404, false, 'Job not found');

  let matchInfo = null;
  let hasApplied = false;
  if (req.user.role === 'worker') {
    const { calculateMatchScore } = require('../services/matching.service');
    matchInfo = await calculateMatchScore(req.user._id, job);
    const application = await Application.findOne({ jobId: job._id, workerId: req.user._id });
    hasApplied = !!application;
  }

  // Get employer profile
  const employerUserId = job.employerId?._id || job.employerId;
  const employerProfile = employerUserId
    ? await EmployerProfile.findOne({ userId: employerUserId })
    : null;

  apiResponse(res, 200, true, 'Job retrieved', { job, matchInfo, hasApplied, employerProfile });
});

// Employer: Get my jobs
const getMyJobs = asyncHandler(async (req, res) => {
  const { status, page, limit } = req.query;
  const { skip, limit: lim } = paginate(page, limit);

  let query = { employerId: req.user._id };
  if (status) query.status = status;

  const jobs = await Job.find(query)
    .populate('requiredSkills.skillId')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(lim);

  const total = await Job.countDocuments(query);

  // Get application counts for each job
  const enrichedJobs = await Promise.all(
    jobs.map(async (job) => {
      const applicantCount = await Application.countDocuments({ jobId: job._id });
      return { ...job.toObject(), applicantCount };
    })
  );

  apiResponse(res, 200, true, 'Jobs retrieved', {
    jobs: enrichedJobs,
    pagination: { page: parseInt(page) || 1, limit: lim, total, pages: Math.ceil(total / lim) },
  });
});

// Employer: Update job
const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findOne({ _id: req.params.id, employerId: req.user._id });
  if (!job) return apiResponse(res, 404, false, 'Job not found');

  const allowedFields = [
    'title', 'description', 'requiredSkills', 'category', 'type',
    'workType', 'location', 'budget', 'duration', 'deadline',
    'workersNeeded', 'visibility', 'assessmentId',
  ];
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      job[field] = req.body[field];
    }
  });

  await job.save();
  apiResponse(res, 200, true, 'Job updated', { job });
});

// Employer: Cancel job
const deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findOne({ _id: req.params.id, employerId: req.user._id });
  if (!job) return apiResponse(res, 404, false, 'Job not found');
  if (job.status === 'completed') {
    return apiResponse(res, 400, false, 'Completed jobs cannot be cancelled');
  }

  job.status = 'cancelled';
  await job.save();

  try {
    await refundEscrow(job._id, 'Job cancelled by employer');
  } catch (escrowErr) {
    console.warn('Escrow refund note:', escrowErr.message);
  }

  apiResponse(res, 200, true, 'Job cancelled');
});

/**
 * @desc    Employer: Create urgent Flash Task (instant dispatch)
 * @route   POST /api/jobs/flash
 * @access  Private (Employer)
 */
const createFlashTask = asyncHandler(async (req, res) => {
  const { title, description, requiredSkills, budget, durationHours = 2, category = 'Development' } = req.body;

  if (!title || typeof title !== 'string' || !description || typeof description !== 'string' || !budget) {
    return apiResponse(res, 400, false, 'Title, description, and budget are required for Flash Task');
  }
  const numericBudget = Number(budget);
  if (!Number.isFinite(numericBudget) || numericBudget <= 0) {
    return apiResponse(res, 400, false, 'Flash task budget must be a positive number');
  }

  if (process.env.NODE_ENV === 'production') {
    const employerProfile = await EmployerProfile.findOne({ userId: req.user._id });
    if (!employerProfile || employerProfile.walletBalance < numericBudget) {
      return apiResponse(
        res,
        400,
        false,
        `Insufficient wallet balance (₹${numericBudget} required) to broadcast this Flash Task.`
      );
    }
  }

  const hours = Math.max(1, Math.min(24, parseInt(durationHours) || 2));
  const deadline = new Date(Date.now() + hours * 3600 * 1000);
  const expiresAt = new Date(Date.now() + 2 * 3600 * 1000); // Listing stays live for 2 hours

  const job = await Job.create({
    employerId: req.user._id,
    title: `[FLASH] ${title.trim()}`,
    description: description.trim(),
    requiredSkills: requiredSkills || [],
    category,
    type: 'micro',
    urgency: 'flash',
    isFlash: true,
    duration: `${hours} hours`,
    durationHours: hours,
    estimatedHours: hours,
    budget: Number(budget),
    deadline,
    expiresAt,
    workersNeeded: 1,
    status: 'open',
    visibility: 'public',
  });

  // Increment employer stats
  await EmployerProfile.findOneAndUpdate(
    { userId: req.user._id },
    { $inc: { totalJobsPosted: 1 } },
    { upsert: true }
  );

  // Broadcast live flash task over Socket.io if initialized
  const io = req.app.get('io');
  if (io) {
    io.emit('flash-task-created', job);
  }

  apiResponse(res, 201, true, 'Flash task broadcasted! Available top workers are being alerted.', { job });
});

/**
 * @desc    Worker: Instantly claim & accept a Flash Task (Atomic lock to prevent race conditions)
 * @route   POST /api/jobs/flash/:id/claim
 * @access  Private (Worker)
 */
const claimFlashTask = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const workerId = req.user._id;

  // Atomic update: only one worker can successfully claim the open, non-expired flash task!
  const job = await Job.findOneAndUpdate(
    {
      _id: id,
      isFlash: true,
      status: 'open',
      expiresAt: { $gt: new Date() },
    },
    {
      status: 'in-progress',
      hiredCount: 1,
    },
    { returnDocument: 'after' }
  ).populate('employerId', 'name avatar');

  if (!job) {
    return apiResponse(res, 409, false, 'Flash task is expired, no longer available, or was already claimed!');
  }

  const employerUserId = job.employerId?._id || job.employerId;

  // Secure funds in Escrow before finalizing assignment (roll back claim if insufficient in production)
  if (employerUserId) {
    try {
      await holdEscrow(job._id, employerUserId, workerId, job.budget);
    } catch (escrowErr) {
      await Job.findByIdAndUpdate(job._id, { status: 'open', hiredCount: 0 });
      return apiResponse(res, escrowErr.statusCode || 400, false, escrowErr.message);
    }
  }

  // Create active Job Assignment
  const dueDate = new Date(Date.now() + (job.durationHours || 2) * 3600 * 1000);
  const assignment = await JobAssignment.create({
    jobId: job._id,
    workerId,
    status: 'in-progress',
    dueDate,
  });

  if (employerUserId) {
    // Notify employer immediately
    await createNotification(
      employerUserId,
      'flash-task-claimed',
      'Flash Task Claimed',
      `Worker ${req.user.name} has claimed your Flash Task "${job.title}". Real-time workspace is active!`,
      'job',
      job._id
    );
  }

  const io = req.app.get('io');
  if (io) {
    io.emit('flash-task-claimed', { jobId: job._id });
  }

  apiResponse(res, 200, true, 'Flash task claimed. You are now assigned to this task.', {
    job,
    assignment,
  });
});

/**
 * @desc    Get all active open Flash Tasks
 * @route   GET /api/jobs/flash/active
 * @access  Public / Private
 */
const getActiveFlashTasks = asyncHandler(async (req, res) => {
  const flashJobs = await Job.find({
    isFlash: true,
    status: 'open',
    expiresAt: { $gt: new Date() },
  })
    .populate('requiredSkills.skillId')
    .populate('employerId', 'name avatar')
    .sort({ createdAt: -1 })
    .limit(20);

  apiResponse(res, 200, true, 'Active flash tasks retrieved', { flashJobs });
});

/**
 * @desc    AI Task Scoper & Fair Price Estimator
 * @route   POST /api/jobs/ai-scope
 * @access  Private (Employer)
 */
const aiScopeJob = asyncHandler(async (req, res) => {
  const { prompt } = req.body;
  if (!prompt || typeof prompt !== 'string' || prompt.trim().length < 5) {
    return apiResponse(res, 400, false, 'Please describe your task in at least a few words');
  }

  const text = prompt.toLowerCase();

  // Intelligent tech skill identification
  const skillsMaster = await Skill.find({});
  const matchedSkills = [];

  skillsMaster.forEach((s) => {
    const sName = s.name.toLowerCase();
    if (text.includes(sName) || (sName === 'javascript' && text.includes('js')) || (sName === 'react' && text.includes('reactjs'))) {
      matchedSkills.push({
        skillId: s._id,
        name: s.name,
        category: s.category,
        level: text.includes('advanced') || text.includes('expert') ? 'advanced' : 'intermediate',
      });
    }
  });

  // Fallback defaults if no direct skill mentioned
  if (matchedSkills.length === 0) {
    const defaultSkill = skillsMaster.find((s) => s.name === 'JavaScript') || skillsMaster[0];
    if (defaultSkill) {
      matchedSkills.push({
        skillId: defaultSkill._id,
        name: defaultSkill.name,
        category: defaultSkill.category,
        level: 'intermediate',
      });
    }
  }

  // Determine complexity
  const highKeywords = ['fullstack', 'enterprise', 'microservice', 'scalable', 'payment', 'stripe', 'auth', 'security', 'docker', 'ci/cd', 'optimization'];
  const lowKeywords = ['fix typo', 'small css', 'button', 'text change', 'color', 'simple script', 'minor bug'];

  let complexity = 'medium';
  if (highKeywords.some((k) => text.includes(k))) complexity = 'high';
  else if (lowKeywords.some((k) => text.includes(k))) complexity = 'low';

  // Compute realistic estimates
  let estimatedHours = 4;
  let minBudget = 2000;
  let maxBudget = 4000;
  let recommendedBudget = 2500;
  let duration = '2 days';

  if (complexity === 'low') {
    estimatedHours = 2;
    minBudget = 800;
    maxBudget = 1800;
    recommendedBudget = 1200;
    duration = '1 day';
  } else if (complexity === 'high') {
    estimatedHours = 10;
    minBudget = 5000;
    maxBudget = 12000;
    recommendedBudget = 7500;
    duration = '4 days';
  }

  // Structured Deliverables Checklist tailored to detected domain & complexity
  const cleanTitle = prompt.length > 60 ? prompt.substring(0, 57).trim() + '...' : prompt.trim();
  const primaryCategory = matchedSkills[0]?.category || 'Development';
  const skillNames = matchedSkills.map((s) => s.name).join(', ');
  const deliverables = [];

  if (text.includes('api') || text.includes('backend') || text.includes('endpoint') || text.includes('auth')) {
    deliverables.push(`API & Validation (${skillNames}): Implement routes, request validation, and clean error handling.`);
  } else if (text.includes('ui') || text.includes('react') || text.includes('dashboard') || text.includes('design')) {
    deliverables.push(`UI Components & Responsiveness (${skillNames}): Build accessible desktop and mobile layouts matching acceptance criteria.`);
  } else if (primaryCategory === 'Database' || text.includes('schema') || text.includes('sql') || text.includes('mongo')) {
    deliverables.push(`Data Modeling & Queries (${skillNames}): Define schemas, indexes, and optimized query paths.`);
  } else {
    deliverables.push(`Core Implementation (${skillNames}): Deliver clean, modular ${primaryCategory.toLowerCase()} solution matching scope.`);
  }

  deliverables.push(
    complexity === 'high'
      ? `Automated Integration & Edge-Case Verification: Test failure states, auth guards, and concurrency safety.`
      : `Verification & Sample Proof: Confirm happy-path and edge-case inputs pass cleanly without regressions.`
  );
  deliverables.push(`Handover Notes & Repository Link: Provide runnable setup instructions or PR link for client review.`);

  apiResponse(res, 200, true, 'AI Scope generated successfully', {
    title: cleanTitle,
    complexity,
    estimatedHours,
    duration,
    fairBudgetRange: { min: minBudget, max: maxBudget, recommended: recommendedBudget },
    matchedSkills,
    deliverables,
    suggestedCategory: matchedSkills[0]?.category || 'Development',
  });
});

// Scope change-request add-on (employer or assigned worker)
const requestChangeOrder = asyncHandler(async (req, res) => {
  const { title, description = '', amount } = req.body;
  const numAmount = Number(amount);
  if (!title || !Number.isFinite(numAmount) || numAmount <= 0) {
    return apiResponse(res, 400, false, 'Change request title and positive amount are required');
  }
  const job = await Job.findById(req.params.id);
  if (!job) return apiResponse(res, 404, false, 'Job not found');

  job.changeRequests = job.changeRequests || [];
  job.changeRequests.push({
    title: String(title).trim().slice(0, 120),
    description: String(description).trim().slice(0, 500),
    amount: Math.round(numAmount),
    requestedBy: req.user._id,
    status: 'pending',
  });
  await job.save();
  apiResponse(res, 201, true, 'Scope change request added', { job, changeRequests: job.changeRequests });
});

const respondChangeOrder = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['accepted', 'declined'].includes(status)) {
    return apiResponse(res, 400, false, 'Status must be accepted or declined');
  }
  const job = await Job.findById(req.params.id);
  if (!job) return apiResponse(res, 404, false, 'Job not found');
  const cr = job.changeRequests.id(req.params.requestId);
  if (!cr) return apiResponse(res, 404, false, 'Change request not found');
  cr.status = status;
  if (status === 'accepted') {
    job.budget = Number(job.budget || 0) + Number(cr.amount || 0);
    job.milestones.push({
      title: `Add-on: ${cr.title}`,
      percentage: 1,
      amount: cr.amount,
      status: 'pending',
    });
  }
  await job.save();
  apiResponse(res, 200, true, `Change request ${status}`, { job, changeRequest: cr });
});

// Public-safe open jobs directory (no auth required)
const getPublicJobs = asyncHandler(async (req, res) => {
  const { search = '', workType = '' } = req.query;
  const query = { status: 'open', visibility: 'public' };
  if (workType && ['remote', 'onsite', 'hybrid'].includes(workType)) query.workType = workType;
  if (search && typeof search === 'string') {
    const safe = escapeRegex(search);
    if (safe) {
      query.$or = [
        { title: { $regex: safe, $options: 'i' } },
        { description: { $regex: safe, $options: 'i' } },
      ];
    }
  }
  const jobs = await Job.find(query)
    .populate('requiredSkills.skillId', 'name')
    .populate('employerId', 'name avatar location')
    .select('title description budget duration workType billingType hourlyRate category requiredSkills createdAt employerId')
    .sort({ createdAt: -1 })
    .limit(30);
  apiResponse(res, 200, true, 'Public jobs retrieved', { jobs });
});

module.exports = {
  createJob,
  getJobs,
  getPublicJobs,
  getJobById,
  getMyJobs,
  updateJob,
  deleteJob,
  createFlashTask,
  claimFlashTask,
  getActiveFlashTasks,
  aiScopeJob,
  requestChangeOrder,
  respondChangeOrder,
};
