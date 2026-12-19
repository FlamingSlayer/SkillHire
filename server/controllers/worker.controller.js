const WorkerProfile = require('../models/WorkerProfile');
const User = require('../models/User');
const WorkerSkill = require('../models/WorkerSkill');
const ProofOfWork = require('../models/ProofOfWork');
const Portfolio = require('../models/Portfolio');
const Feedback = require('../models/Feedback');
const Endorsement = require('../models/Endorsement');
const { asyncHandler, apiResponse, paginate, sanitizeHttpUrl } = require('../utils/helpers');

/**
 * @desc    Get worker's own profile
 * @route   GET /api/workers/profile
 * @access  Private (Worker)
 */
const getMyProfile = asyncHandler(async (req, res) => {
  let profile = await WorkerProfile.findOne({ userId: req.user._id });
  if (!profile) {
    profile = await WorkerProfile.create({ userId: req.user._id });
  }
  const skills = await WorkerSkill.find({ workerId: req.user._id }).populate('skillId');
  const proofOfWork = await ProofOfWork.find({ workerId: req.user._id })
    .populate('skillsUsed')
    .sort({ createdAt: -1 });

  apiResponse(res, 200, true, 'Profile retrieved', {
    user: req.user,
    profile,
    skills,
    proofOfWork,
  });
});

/**
 * @desc    Update worker profile
 * @route   PUT /api/workers/profile
 * @access  Private (Worker)
 */
const updateProfile = asyncHandler(async (req, res) => {
  const {
    bio, headline, bannerUrl, hourlyRate, yearsExperience, languages,
    resumeUrl, resumeName, websiteUrl, experience, education, certifications,
    availability, preferredWorkType, preferredHours, timezone, weeklyHoursAvailable,
    portfolioLinks, githubUrl, linkedinUrl, name, phone, location, avatar,
  } = req.body;

  const isSafeAssetUrl = (u) => !u || u.startsWith('/api/uploads/') || sanitizeHttpUrl(u) !== null;
  const cleanGithub = githubUrl !== undefined ? sanitizeHttpUrl(githubUrl) : undefined;
  const cleanLinkedin = linkedinUrl !== undefined ? sanitizeHttpUrl(linkedinUrl) : undefined;
  const cleanWebsite = websiteUrl !== undefined ? sanitizeHttpUrl(websiteUrl) : undefined;
  if (cleanGithub === null || cleanLinkedin === null || cleanWebsite === null) {
    return apiResponse(res, 400, false, 'Profile URLs must be valid http:// or https:// links');
  }
  if (!isSafeAssetUrl(avatar) || !isSafeAssetUrl(bannerUrl) || !isSafeAssetUrl(resumeUrl)) {
    return apiResponse(res, 400, false, 'Uploaded media URLs must be valid local uploads or http(s) links');
  }
  const cleanPortfolioLinks = Array.isArray(portfolioLinks)
    ? portfolioLinks.map((u) => sanitizeHttpUrl(u)).filter(Boolean)
    : undefined;

  // Update user fields (including avatar photo)
  if (name !== undefined || phone !== undefined || location !== undefined || avatar !== undefined) {
    await User.findByIdAndUpdate(req.user._id, {
      ...(name !== undefined && { name }),
      ...(phone !== undefined && { phone }),
      ...(location !== undefined && { location }),
      ...(avatar !== undefined && { avatar }),
    });
  }

  // Update profile fields
  const profile = await WorkerProfile.findOneAndUpdate(
    { userId: req.user._id },
    {
      ...(bio !== undefined && { bio }),
      ...(headline !== undefined && { headline: String(headline).trim().slice(0, 120) }),
      ...(bannerUrl !== undefined && { bannerUrl }),
      ...(hourlyRate !== undefined && { hourlyRate: Math.max(0, Number(hourlyRate) || 0) }),
      ...(yearsExperience !== undefined && { yearsExperience: Math.max(0, Math.min(60, Number(yearsExperience) || 0)) }),
      ...(Array.isArray(languages) && { languages: languages.map((l) => String(l).trim()).filter(Boolean).slice(0, 15) }),
      ...(resumeUrl !== undefined && { resumeUrl }),
      ...(resumeName !== undefined && { resumeName: String(resumeName).slice(0, 120) }),
      ...(cleanWebsite !== undefined && { websiteUrl: cleanWebsite }),
      ...(Array.isArray(experience) && { experience: experience.slice(0, 15) }),
      ...(Array.isArray(education) && { education: education.slice(0, 10) }),
      ...(Array.isArray(certifications) && { certifications: certifications.slice(0, 15) }),
      ...(availability && { availability }),
      ...(preferredWorkType && { preferredWorkType }),
      ...(preferredHours !== undefined && { preferredHours }),
      ...(timezone !== undefined && { timezone: String(timezone).trim().slice(0, 60) }),
      ...(weeklyHoursAvailable !== undefined && { weeklyHoursAvailable: Math.max(0, Math.min(80, Number(weeklyHoursAvailable) || 0)) }),
      ...(cleanPortfolioLinks && { portfolioLinks: cleanPortfolioLinks }),
      ...(cleanGithub !== undefined && { githubUrl: cleanGithub }),
      ...(cleanLinkedin !== undefined && { linkedinUrl: cleanLinkedin }),
    },
    { returnDocument: 'after', upsert: true, runValidators: true }
  );

  const user = await User.findById(req.user._id);

  apiResponse(res, 200, true, 'Profile updated', { user, profile });
});

/**
 * @desc    View a worker's public profile
 * @route   GET /api/workers/:id
 * @access  Public
 */
const getWorkerById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user || user.role !== 'worker' || !user.isActive) {
    return apiResponse(res, 404, false, 'Worker not found');
  }

  const profile = await WorkerProfile.findOne({ userId: req.params.id })
    .select('-walletBalance -escrowHeld -githubVerification');
  const SkillCertificate = require('../models/SkillCertificate');
  const [skills, proofOfWork, portfolioProjects, revealedFeedbacks, endorsements, certificates] = await Promise.all([
    WorkerSkill.find({ workerId: req.params.id }).populate('skillId'),
    ProofOfWork.find({ workerId: req.params.id }).populate('skillsUsed').sort({ createdAt: -1 }),
    Portfolio.find({ userId: req.params.id }).sort({ createdAt: -1 }).limit(12),
    Feedback.find({ toUserId: req.params.id, type: 'employer-to-worker', isRevealed: true })
      .populate('fromUserId', 'name avatar')
      .populate('jobId', 'title')
      .sort({ createdAt: -1 })
      .limit(10),
    Endorsement.find({ workerId: req.params.id })
      .populate('endorsedBy', 'name role')
      .populate('skillId', 'name')
      .sort({ createdAt: -1 })
      .limit(15),
    SkillCertificate.find({ workerId: req.params.id, validUntil: { $gt: new Date() } })
      .select('certificateId skillName scorePercentage issuedAt validUntil')
      .sort({ issuedAt: -1 })
      .limit(12),
  ]);

  // Apply privacy settings
  const publicUser = {
    _id: user._id,
    name: user.name,
    avatar: user.avatar,
    role: user.role,
    isVerified: user.isVerified,
    ...(profile?.showEmail && { email: user.email }),
    ...(profile?.showPhone && { phone: user.phone }),
    ...(profile?.showLocation && { location: user.location }),
  };

  const verifiedSkills = skills.filter((s) => s.verificationStatus && s.verificationStatus !== 'unverified');
  const screeningSummary = {
    verifiedSkillCount: verifiedSkills.length,
    totalSkillCount: skills.length,
    topVerifiedSkills: verifiedSkills.slice(0, 4).map((s) => s.skillId?.name).filter(Boolean),
    completionRate: profile?.completionRate || 0,
    onTimeRate: profile?.onTimeRate || 0,
    reliabilityScore: profile?.reliabilityScore || 0,
    overallRating: profile?.overallRating || 0,
    availability: profile?.availability || 'available',
    weeklyHoursAvailable: profile?.weeklyHoursAvailable || 20,
    timezone: profile?.timezone || 'Asia/Kolkata',
    headline: verifiedSkills.length > 0
      ? `${verifiedSkills.length} verified skill${verifiedSkills.length === 1 ? '' : 's'} · ${profile?.completionRate || 0}% completion · ${profile?.onTimeRate || 0}% on-time`
      : `New specialist · ${skills.length} listed skill${skills.length === 1 ? '' : 's'}`,
  };

  apiResponse(res, 200, true, 'Worker profile retrieved', {
    user: publicUser,
    profile,
    skills,
    proofOfWork,
    portfolioProjects,
    revealedFeedbacks,
    endorsements,
    certificates,
    screeningSummary,
  });
});

/**
 * @desc    Search/filter workers (for employers)
 * @route   GET /api/workers
 * @access  Private (Employer)
 */
const searchWorkers = asyncHandler(async (req, res) => {
  const { skill, level, minRating, availability, location, page, limit } = req.query;
  const { skip, limit: lim } = paginate(page, limit);

  let query = {};
  const parsedMinRating = minRating !== undefined ? parseFloat(minRating) : NaN;
  if (Number.isFinite(parsedMinRating)) query.overallRating = { $gte: parsedMinRating };
  if (availability && typeof availability === 'string') query.availability = availability;

  const profiles = await WorkerProfile.find(query).sort({ overallRating: -1 });

  // Populate & filter user and skills before paginating so page totals are accurate
  const filtered = [];
  for (const profile of profiles) {
    const user = await User.findById(profile.userId);
    if (!user || !user.isActive || user.role !== 'worker') continue;
    if (typeof location === 'string' && location && (!user.location || !user.location.toLowerCase().includes(location.toLowerCase()))) continue;

    const skills = await WorkerSkill.find({ workerId: profile.userId }).populate('skillId');

    // Filter by skill (and optional level) if specified
    if (typeof skill === 'string' && skill) {
      const hasSkill = skills.some(
        (s) =>
          s.skillId &&
          s.skillId.name.toLowerCase().includes(skill.toLowerCase()) &&
          (!level || s.proficiencyLevel === level)
      );
      if (!hasSkill) continue;
    } else if (typeof level === 'string' && level) {
      const hasLevel = skills.some((s) => s.proficiencyLevel === level);
      if (!hasLevel) continue;
    }

    filtered.push({
      user: {
        _id: user._id,
        name: user.name,
        avatar: user.avatar,
        ...(profile.showLocation && { location: user.location }),
      },
      profile,
      skills,
    });
  }

  const total = filtered.length;
  const results = filtered.slice(skip, skip + lim);

  apiResponse(res, 200, true, 'Workers retrieved', {
    workers: results,
    pagination: {
      page: Math.max(1, parseInt(page) || 1),
      limit: lim,
      total,
      pages: Math.ceil(total / lim),
    },
  });
});

/**
 * @desc    Update privacy settings
 * @route   PUT /api/workers/privacy
 * @access  Private (Worker)
 */
const updatePrivacy = asyncHandler(async (req, res) => {
  const { showEmail, showPhone, showLocation } = req.body;

  const profile = await WorkerProfile.findOneAndUpdate(
    { userId: req.user._id },
    {
      ...(showEmail !== undefined && { showEmail }),
      ...(showPhone !== undefined && { showPhone }),
      ...(showLocation !== undefined && { showLocation }),
    },
    { returnDocument: 'after', upsert: true }
  );

  apiResponse(res, 200, true, 'Privacy settings updated', { profile });
});

/**
 * @desc    Generate ownership challenge code for GitHub verification
 * @route   POST /api/workers/github-challenge
 * @access  Private (Worker)
 */
const generateGithubChallenge = asyncHandler(async (req, res) => {
  const { githubUsername } = req.body;
  if (!githubUsername || typeof githubUsername !== 'string') {
    return apiResponse(res, 400, false, 'Valid GitHub username is required');
  }

  const cleanUsername = githubUsername.trim().replace(/^@/, '');
  if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(cleanUsername)) {
    return apiResponse(res, 400, false, 'Invalid GitHub username format');
  }

  // Prevent account squatting: Check if another worker is already verified with this username
  const alreadyClaimed = await WorkerProfile.findOne({
    'githubStats.username': new RegExp('^' + cleanUsername + '$', 'i'),
    'githubStats.isVerified': true,
    userId: { $ne: req.user._id },
  });

  if (alreadyClaimed) {
    return apiResponse(res, 409, false, `GitHub account @${cleanUsername} is already verified by another worker on SkillHire.`);
  }

  const crypto = require('crypto');
  const challengeCode = `skillhire-verify-${crypto.randomBytes(3).toString('hex')}`;
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

  await WorkerProfile.findOneAndUpdate(
    { userId: req.user._id },
    {
      githubVerification: {
        challengeCode,
        targetUsername: cleanUsername,
        expiresAt,
      },
    },
    { returnDocument: 'after', upsert: true }
  );

  apiResponse(res, 200, true, 'Verification challenge generated', {
    targetUsername: cleanUsername,
    challengeCode,
    expiresAt,
    instructions: `Add "${challengeCode}" to your GitHub profile Bio (or create a public Gist) to prove you own @${cleanUsername}.`,
  });
});

/**
 * @desc    Unlink verified GitHub account
 * @route   DELETE /api/workers/unlink-github
 * @access  Private (Worker)
 */
const unlinkGithubProfile = asyncHandler(async (req, res) => {
  await WorkerProfile.findOneAndUpdate(
    { userId: req.user._id },
    {
      githubUrl: '',
      githubStats: {
        username: '',
        publicRepos: 0,
        totalStars: 0,
        topLanguages: [],
        verificationHash: '',
        syncedAt: null,
        isVerified: false,
      },
      githubVerification: {
        challengeCode: '',
        targetUsername: '',
        expiresAt: null,
      },
    }
  );

  apiResponse(res, 200, true, 'GitHub account unlinked successfully');
});

/**
 * @desc    Sync and verify GitHub profile with cryptographic proof of ownership
 * @route   POST /api/workers/sync-github
 * @access  Private (Worker)
 */
const syncGithubProfile = asyncHandler(async (req, res) => {
  const { githubUsername } = req.body;
  if (!githubUsername || typeof githubUsername !== 'string') {
    return apiResponse(res, 400, false, 'Valid GitHub username is required');
  }

  const cleanUsername = githubUsername.trim().replace(/^@/, '');
  if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(cleanUsername)) {
    return apiResponse(res, 400, false, 'Invalid GitHub username format');
  }

  // Prevent account squatting
  const alreadyClaimed = await WorkerProfile.findOne({
    'githubStats.username': new RegExp('^' + cleanUsername + '$', 'i'),
    'githubStats.isVerified': true,
    userId: { $ne: req.user._id },
  });

  if (alreadyClaimed) {
    return apiResponse(res, 409, false, `GitHub account @${cleanUsername} is already verified by another worker on SkillHire.`);
  }

  let profile = await WorkerProfile.findOne({ userId: req.user._id });
  if (!profile) {
    profile = await WorkerProfile.create({ userId: req.user._id });
  }

  const isAlreadyVerifiedOwner =
    profile.githubStats?.isVerified &&
    profile.githubStats?.username?.toLowerCase() === cleanUsername.toLowerCase();

  // If NOT already verified, strictly require the challenge code verification
  if (!isAlreadyVerifiedOwner) {
    const verification = profile.githubVerification;
    if (
      !verification ||
      !verification.challengeCode ||
      verification.targetUsername?.toLowerCase() !== cleanUsername.toLowerCase()
    ) {
      return apiResponse(
        res,
        400,
        false,
        `No verification challenge active for @${cleanUsername}. Please generate a verification code first.`
      );
    }

    if (new Date() > new Date(verification.expiresAt)) {
      return apiResponse(
        res,
        400,
        false,
        'Verification code has expired. Please generate a new verification code.'
      );
    }
  }

  const crypto = require('crypto');
  let userData;
  let reposData = [];

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);

    const userRes = await fetch(`https://api.github.com/users/${encodeURIComponent(cleanUsername)}`, {
      headers: { 'User-Agent': 'SkillHire-Platform' },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!userRes.ok) {
      if (userRes.status === 404) {
        return apiResponse(res, 404, false, `GitHub user "${cleanUsername}" not found on GitHub`);
      }
      if (userRes.status === 403) {
        return apiResponse(res, 429, false, 'GitHub API rate limit exceeded. Please try again in a few minutes.');
      }
      return apiResponse(res, userRes.status, false, 'Failed to fetch GitHub profile');
    }

    userData = await userRes.json();

    // Check ownership challenge if first-time verification
    if (!isAlreadyVerifiedOwner) {
      const challengeCode = profile.githubVerification.challengeCode;
      const inBio = Boolean(userData.bio && userData.bio.includes(challengeCode));
      const inBlog = Boolean(userData.blog && userData.blog.includes(challengeCode));

      let inGist = false;
      try {
        const gistsController = new AbortController();
        const gistsTimeout = setTimeout(() => gistsController.abort(), 4000);
        const gistsRes = await fetch(`https://api.github.com/users/${encodeURIComponent(cleanUsername)}/gists?per_page=10`, {
          headers: { 'User-Agent': 'SkillHire-Platform' },
          signal: gistsController.signal,
        });
        clearTimeout(gistsTimeout);
        if (gistsRes.ok) {
          const gistsData = await gistsRes.json();
          inGist = gistsData.some(g =>
            (g.description && g.description.includes(challengeCode)) ||
            Object.keys(g.files || {}).some(fileName => fileName.includes(challengeCode))
          );
        }
      } catch (e) {
        // gist fallback
      }

      if (!inBio && !inBlog && !inGist) {
        return apiResponse(
          res,
          400,
          false,
          `Ownership verification failed: Code "${challengeCode}" not found in @${cleanUsername}'s GitHub Bio or public Gists. To verify you own this account, paste "${challengeCode}" into your GitHub Bio at github.com/settings/profile, then click "Verify Ownership".`
        );
      }
    }

    const reposController = new AbortController();
    const reposTimeoutId = setTimeout(() => reposController.abort(), 7000);

    const reposRes = await fetch(`https://api.github.com/users/${encodeURIComponent(cleanUsername)}/repos?per_page=30&sort=updated`, {
      headers: { 'User-Agent': 'SkillHire-Platform' },
      signal: reposController.signal,
    });
    clearTimeout(reposTimeoutId);

    if (reposRes.ok) {
      reposData = await reposRes.json();
    }
  } catch (fetchErr) {
    console.error('GitHub API error:', fetchErr.message);
    return apiResponse(res, 502, false, 'Could not connect to GitHub API. Please check internet connection.');
  }

  // Aggregate metrics
  const publicRepos = userData.public_repos || 0;
  const totalStars = reposData.reduce((acc, r) => acc + (r.stargazers_count || 0), 0);

  // Compute top languages
  const languageCounts = {};
  reposData.forEach((r) => {
    if (r.language) {
      languageCounts[r.language] = (languageCounts[r.language] || 0) + 1;
    }
  });
  const topLanguages = Object.entries(languageCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([lang]) => lang);

  // Cryptographic Verification Proof Hash
  const verificationHash = crypto
    .createHmac('sha256', process.env.JWT_SECRET || 'skillhire_secret_salt')
    .update(`${req.user._id}:${cleanUsername}:${publicRepos}:${totalStars}:${new Date().toDateString()}`)
    .digest('hex');

  // Update Worker Profile
  const updatedProfile = await WorkerProfile.findOneAndUpdate(
    { userId: req.user._id },
    {
      githubUrl: userData.html_url,
      githubStats: {
        username: cleanUsername,
        publicRepos,
        totalStars,
        topLanguages,
        verificationHash,
        syncedAt: new Date(),
        isVerified: true,
      },
      githubVerification: {
        challengeCode: '',
        targetUsername: '',
        expiresAt: null,
      },
    },
    { returnDocument: 'after', upsert: true }
  );

  // Auto-generate verified Proof of Work entries for top 3 repositories
  const topRepos = reposData
    .filter((r) => !r.fork)
    .sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0))
    .slice(0, 3);

  for (const repo of topRepos) {
    const existingProof = await ProofOfWork.findOne({
      workerId: req.user._id,
      githubLink: repo.html_url,
    });

    if (!existingProof) {
      await ProofOfWork.create({
        workerId: req.user._id,
        title: repo.name,
        description: repo.description || `Public GitHub repository with ${repo.stargazers_count || 0} stars in ${repo.language || 'Code'}`,
        githubLink: repo.html_url,
        demoLink: repo.homepage || '',
        completionDate: new Date(repo.updated_at),
        isVerified: true,
        clientRating: 5,
        clientFeedback: `Cryptographically verified via GitHub Sync (Stars: ${repo.stargazers_count}, Language: ${repo.language || 'Multi-language'})`,
      });
    }
  }

  // Auto-verify Git skill on WorkerSkill when GitHub ownership is verified
  const Skill = require('../models/Skill');
  const gitSkill = await Skill.findOne({ name: /^git$/i });
  if (gitSkill) {
    const existingGit = await WorkerSkill.findOne({ workerId: req.user._id, skillId: gitSkill._id });
    const nextGitStatus = existingGit?.verificationStatus === 'work-verified'
      ? 'work-verified'
      : 'practical-verified';
    await WorkerSkill.findOneAndUpdate(
      { workerId: req.user._id, skillId: gitSkill._id },
      {
        $set: {
          verificationStatus: nextGitStatus,
          lastVerifiedAt: new Date(),
        },
        $setOnInsert: {
          proficiencyLevel: 'intermediate',
          selfDeclared: false,
        },
      },
      { upsert: true }
    );
  }

  apiResponse(res, 200, true, `GitHub account @${cleanUsername} ownership successfully verified! You can now remove the verification code from your GitHub bio.`, {
    githubStats: updatedProfile.githubStats,
    importedReposCount: topRepos.length,
    verificationHash,
  });
});

/**
 * @desc    Public-safe specialist directory (no auth required)
 * @route   GET /api/workers/public
 * @access  Public
 */
const getPublicWorkers = asyncHandler(async (req, res) => {
  const { search = '' } = req.query;
  const profiles = await WorkerProfile.find({})
    .select('-walletBalance -escrowHeld -githubVerification')
    .sort({ overallRating: -1, totalJobsCompleted: -1 })
    .limit(40);
  const userIds = profiles.map((p) => p.userId);
  const [users, workerSkills] = await Promise.all([
    User.find({ _id: { $in: userIds }, role: 'worker', isActive: true }).select('name avatar location isVerified'),
    WorkerSkill.find({ workerId: { $in: userIds } }).populate('skillId', 'name'),
  ]);
  const userMap = new Map(users.map((u) => [String(u._id), u]));
  const skillMap = new Map();
  workerSkills.forEach((ws) => {
    const k = String(ws.workerId);
    if (!skillMap.has(k)) skillMap.set(k, []);
    skillMap.get(k).push(ws);
  });

  const lower = String(search || '').trim().toLowerCase();
  const workers = profiles
    .map((p) => {
      const user = userMap.get(String(p.userId));
      if (!user) return null;
      const skills = skillMap.get(String(p.userId)) || [];
      if (lower) {
        const hay = `${user.name} ${p.headline || ''} ${p.bio || ''} ${skills.map((s) => s.skillId?.name || '').join(' ')}`.toLowerCase();
        if (!hay.includes(lower)) return null;
      }
      return { user, profile: p, skills };
    })
    .filter(Boolean)
    .slice(0, 30);

  apiResponse(res, 200, true, 'Public talent directory retrieved', { workers });
});

module.exports = {
  getMyProfile,
  updateProfile,
  getWorkerById,
  getPublicWorkers,
  searchWorkers,
  updatePrivacy,
  generateGithubChallenge,
  syncGithubProfile,
  unlinkGithubProfile,
};
