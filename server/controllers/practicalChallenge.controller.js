const PracticalChallenge = require('../models/PracticalChallenge');
const WorkerSkill = require('../models/WorkerSkill');
const Skill = require('../models/Skill');
const { asyncHandler, apiResponse } = require('../utils/helpers');
const {
  getSupportedLanguages,
  getStarterTemplates,
  executeChallengeSuite,
} = require('../services/codeRunner.service');

// Seed realistic, unsolved practical coding challenges if missing
const ensureSeedChallenges = async () => {
  const existingCount = await PracticalChallenge.countDocuments();
  const jsSkill = await Skill.findOne({ name: 'JavaScript' });
  const nodeSkill = await Skill.findOne({ name: 'Node.js' });
  const tsSkill = await Skill.findOne({ name: 'TypeScript' });
  const reactSkill = await Skill.findOne({ name: 'React' });
  const fallbackId = jsSkill?._id || reactSkill?._id || new (require('mongoose').Types.ObjectId)();

  const defaultChallenges = [
    {
      title: 'Group Anagrams & Frequency Count',
      skillId: jsSkill?._id || fallbackId,
      category: 'Development',
      difficulty: 'easy',
      instructions: `Write a function \`solution(words)\` that takes an array of strings and groups all anagrams together into separate arrays. Preserve input order within groups and sort the final groups by length descending.

Example:
Input: \`["eat", "tea", "tan", "ate", "nat", "bat"]\`
Output: \`[["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]\``,
      starterCode: `/**
 * Groups anagrams together and sorts groups by size descending.
 * @param {string[]} words
 * @returns {string[][]}
 */
function solution(words) {
  // TODO: Implement grouping by canonical character signature
  return [];
}`,
      functionName: 'solution',
      testCases: [
        {
          input: '["eat", "tea", "tan", "ate", "nat", "bat"]',
          expectedOutput: '[["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]',
          description: 'Basic array of words with multiple anagrams',
          isHidden: false,
        },
        {
          input: '["listen", "silent", "enlist"]',
          expectedOutput: '[["listen", "silent", "enlist"]]',
          description: 'All words are anagrams',
          isHidden: false,
        },
        {
          input: '["apple", "banana", "carrot"]',
          expectedOutput: '[["apple"], ["banana"], ["carrot"]]',
          description: 'No anagrams present',
          isHidden: true,
        },
      ],
    },
    {
      title: 'Retry Budget & Exponential Backoff',
      skillId: jsSkill?._id || fallbackId,
      category: 'Development',
      difficulty: 'medium',
      instructions: `Implement \`solution(maxRetries, attemptsNeeded)\` simulating an HTTP retry loop.
Return \`{ success: true, attemptsTaken: Number }\` if the call succeeds within \`maxRetries\` attempts, or \`{ success: false, attemptsTaken: maxRetries }\` if retries are exhausted.`,
      starterCode: `/**
 * Simulates bounded retry logic.
 * @param {number} maxRetries
 * @param {number} attemptsNeeded
 * @returns {{ success: boolean, attemptsTaken: number }}
 */
function solution(maxRetries, attemptsNeeded) {
  // TODO: Count attempts up to maxRetries
  return { success: false, attemptsTaken: 0 };
}`,
      functionName: 'solution',
      testCases: [
        {
          input: '3, 2',
          expectedOutput: '{"success":true,"attemptsTaken":2}',
          description: 'Succeeds on attempt 2 with 3 max retries',
          isHidden: false,
        },
        {
          input: '2, 5',
          expectedOutput: '{"success":false,"attemptsTaken":2}',
          description: 'Fails when attempts needed exceed max retries',
          isHidden: false,
        },
        {
          input: '5, 5',
          expectedOutput: '{"success":true,"attemptsTaken":5}',
          description: 'Succeeds on exact last retry',
          isHidden: true,
        },
      ],
    },
    {
      title: 'Deep Object Flattener',
      skillId: tsSkill?._id || jsSkill?._id || fallbackId,
      category: 'Development',
      difficulty: 'hard',
      instructions: `Write \`solution(obj)\` that flattens a nested plain object using dot notation for keys (leave arrays intact as values).

Example:
Input: \`{ user: { profile: { name: "Alex", age: 24 } }, active: true }\`
Output: \`{ "user.profile.name": "Alex", "user.profile.age": 24, "active": true }\``,
      starterCode: `/**
 * Flattens deeply nested plain objects using dot notation.
 * @param {Record<string, any>} obj
 * @returns {Record<string, any>}
 */
function solution(obj) {
  // TODO: Recursively flatten nested objects (keep arrays intact)
  return {};
}`,
      functionName: 'solution',
      testCases: [
        {
          input: '{"user":{"profile":{"name":"Alex","age":24}},"active":true}',
          expectedOutput: '{"user.profile.name":"Alex","user.profile.age":24,"active":true}',
          description: 'Deeply nested properties flattened',
          isHidden: false,
        },
        {
          input: '{"a":1,"b":2}',
          expectedOutput: '{"a":1,"b":2}',
          description: 'Flat object remains same',
          isHidden: false,
        },
        {
          input: '{"x":{"y":{"z":{"w":100}}}}',
          expectedOutput: '{"x.y.z.w":100}',
          description: '4-level nested chain',
          isHidden: true,
        },
      ],
    },
    {
      title: 'Balanced Brackets & Syntax Validator',
      skillId: jsSkill?._id || fallbackId,
      category: 'Development',
      difficulty: 'easy',
      instructions: `Write \`solution(expr)\` that returns \`true\` if every opening bracket \`(\`, \`{\`, \`[\` in \`expr\` is closed in the correct order by \`)\`, \`}\`, \`]\`, and \`false\` otherwise. Ignore non-bracket characters.`,
      starterCode: `/**
 * Validates balanced brackets using a stack.
 * @param {string} expr
 * @returns {boolean}
 */
function solution(expr) {
  // TODO: Validate (), {}, [] nesting
  return false;
}`,
      functionName: 'solution',
      testCases: [
        {
          input: '"({[a + b]})"',
          expectedOutput: 'true',
          description: 'Properly nested brackets with expression text',
          isHidden: false,
        },
        {
          input: '"([)]"',
          expectedOutput: 'false',
          description: 'Interleaved mismatched brackets',
          isHidden: false,
        },
        {
          input: '"((()"',
          expectedOutput: 'false',
          description: 'Unclosed opening brackets',
          isHidden: true,
        },
      ],
    },
    {
      title: 'Sliding Window Rate Limiter Filter',
      skillId: nodeSkill?._id || jsSkill?._id || fallbackId,
      category: 'Development',
      difficulty: 'medium',
      instructions: `Given an array of sorted request timestamps \`timestamps\` (in ms), a \`windowMs\`, and \`limit\`, write \`solution(timestamps, windowMs, limit)\` returning a boolean array where entry \`i\` is \`true\` if request \`i\` is allowed (fewer than \`limit\` prior allowed requests occurred within \`[t - windowMs + 1, t]\`) and \`false\` if rate-limited.`,
      starterCode: `/**
 * Filters requests against a sliding time window rate limit.
 * @param {number[]} timestamps
 * @param {number} windowMs
 * @param {number} limit
 * @returns {boolean[]}
 */
function solution(timestamps, windowMs, limit) {
  // TODO: Maintain accepted timestamps within [t - windowMs + 1, t]
  return [];
}`,
      functionName: 'solution',
      testCases: [
        {
          input: '[100, 200, 300, 400, 1150], 1000, 3',
          expectedOutput: '[true,true,true,false,true]',
          description: 'Blocks 4th request inside 1000ms window, allows after window slides',
          isHidden: false,
        },
        {
          input: '[0, 500, 1000], 1000, 2',
          expectedOutput: '[true,true,true]',
          description: 'Allows request exactly after 1000ms boundary',
          isHidden: false,
        },
        {
          input: '[10, 20, 30, 40], 100, 1',
          expectedOutput: '[true,false,false,false]',
          description: 'Strict single request per window',
          isHidden: true,
        },
      ],
    },
    {
      title: 'Merge Overlapping Calendar Intervals',
      skillId: tsSkill?._id || jsSkill?._id || fallbackId,
      category: 'Development',
      difficulty: 'medium',
      instructions: `Write \`solution(intervals)\` that takes an array of \`[start, end]\` integer ranges, merges any overlapping or touching ranges, and returns them sorted by start ascending.`,
      starterCode: `/**
 * Merges overlapping [start, end] intervals.
 * @param {number[][]} intervals
 * @returns {number[][]}
 */
function solution(intervals) {
  // TODO: Sort intervals and merge overlapping ranges
  return [];
}`,
      functionName: 'solution',
      testCases: [
        {
          input: '[[1,3],[2,6],[8,10],[15,18]]',
          expectedOutput: '[[1,6],[8,10],[15,18]]',
          description: 'Standard overlapping intervals',
          isHidden: false,
        },
        {
          input: '[[5,8],[1,4],[4,5]]',
          expectedOutput: '[[1,8]]',
          description: 'Unsorted touching intervals merge into one',
          isHidden: false,
        },
        {
          input: '[]',
          expectedOutput: '[]',
          description: 'Empty input array',
          isHidden: true,
        },
      ],
    },
  ];

  if (existingCount === 0) {
    await PracticalChallenge.insertMany(defaultChallenges);
    return;
  }

  // Upgrade previously seeded pre-solved starterCode stubs to unsolved TODO stubs and add any missing challenges
  for (const chal of defaultChallenges) {
    const existing = await PracticalChallenge.findOne({ title: chal.title });
    if (!existing) {
      await PracticalChallenge.create(chal);
    } else if (
      existing.starterCode &&
      !existing.starterCode.includes('TODO:') &&
      (existing.starterCode.includes('Object.values(map)') ||
        existing.starterCode.includes('attempts >= attemptsNeeded') ||
        existing.starterCode.includes('function recurse('))
    ) {
      existing.starterCode = chal.starterCode;
      await existing.save();
    }
  }
};

// List all practical coding challenges
const getChallenges = asyncHandler(async (req, res) => {
  await ensureSeedChallenges();

  const challenges = await PracticalChallenge.find({ isActive: true })
    .populate('skillId', 'name category')
    .select('-testCases.expectedOutput');

  apiResponse(res, 200, true, 'Practical challenges retrieved', { challenges });
});

// Get single challenge details
const getChallengeById = asyncHandler(async (req, res) => {
  await ensureSeedChallenges();

  const challenge = await PracticalChallenge.findById(req.params.id).populate('skillId', 'name category');
  if (!challenge) return apiResponse(res, 404, false, 'Challenge not found');

  // Strip hidden test case expected outputs for security
  const safeTestCases = challenge.testCases.map((tc) => ({
    input: tc.input,
    expectedOutput: tc.isHidden ? '[Hidden Test Case]' : tc.expectedOutput,
    description: tc.description,
    isHidden: tc.isHidden,
  }));

  apiResponse(res, 200, true, 'Challenge retrieved', {
    challenge: {
      ...challenge.toObject(),
      starterTemplates: getStarterTemplates(challenge),
      testCases: safeTestCases,
    },
  });
});

// Get supported runtime languages & active sandbox mode
const getLanguages = asyncHandler(async (req, res) => {
  apiResponse(res, 200, true, 'Supported code runner languages retrieved', {
    languages: getSupportedLanguages(),
  });
});

// Execute and evaluate code safely inside configured sandbox (Judge0 or Node VM)
const executeChallenge = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { code, language = 'javascript', sampleOnly = false } = req.body;

  if (!code || typeof code !== 'string') {
    return apiResponse(res, 400, false, 'Source code is required');
  }
  if (code.length > 25000) {
    return apiResponse(res, 400, false, 'Source code exceeds maximum allowed length (25,000 characters)');
  }

  const challenge = await PracticalChallenge.findById(id).populate('skillId');
  if (!challenge) return apiResponse(res, 404, false, 'Challenge not found');

  if (!challenge.testCases || challenge.testCases.length === 0) {
    return apiResponse(res, 400, false, 'Challenge has no test cases configured');
  }

  const targetCases = sampleOnly
    ? challenge.testCases.filter((tc) => !tc.isHidden)
    : challenge.testCases;

  if (targetCases.length === 0) {
    return apiResponse(res, 400, false, 'No public sample test cases configured');
  }

  let suiteResult;
  try {
    suiteResult = await executeChallengeSuite({
      code,
      functionName: challenge.functionName,
      testCases: targetCases,
      language,
    });
  } catch (execError) {
    return apiResponse(res, execError.statusCode || 400, false, execError.message);
  }

  const { allPassed, passedCount, totalTests, score, testResults, runner } = suiteResult;

  // Award Level 3 Practical Verification only on full submission (never on sample-only test runs)
  let certificate = null;
  if (!sampleOnly && allPassed && req.user.role === 'worker') {
    let targetSkillId = challenge.skillId?._id || challenge.skillId;
    if (!targetSkillId) {
      const jsFallback = await Skill.findOne({ name: 'JavaScript' });
      targetSkillId = jsFallback?._id;
    }

    if (targetSkillId) {
      const existingSkill = await WorkerSkill.findOne({ workerId: req.user._id, skillId: targetSkillId });
      const nextStatus = existingSkill?.verificationStatus === 'work-verified'
        ? 'work-verified'
        : 'practical-verified';

      await WorkerSkill.findOneAndUpdate(
        {
          workerId: req.user._id,
          skillId: targetSkillId,
        },
        {
          $set: {
            verificationStatus: nextStatus,
            assessmentScore: Math.max(existingSkill?.assessmentScore || 0, 100),
            lastVerifiedAt: new Date(),
          },
          $setOnInsert: {
            proficiencyLevel: 'intermediate',
          },
        },
        { upsert: true }
      );

      const SkillCertificate = require('../models/SkillCertificate');
      const { generateCertificateId, DAY_MS, CYCLE_DAYS } = require('../services/assessmentCycle.service');
      const skillDoc = await Skill.findById(targetSkillId);
      const existingCert = await SkillCertificate.findOne({
        workerId: req.user._id,
        assessmentId: challenge._id,
        sourceType: 'practical',
        validUntil: { $gt: new Date() },
      });
      certificate = existingCert || await SkillCertificate.create({
        certificateId: generateCertificateId('CODE'),
        workerId: req.user._id,
        assessmentId: challenge._id,
        sourceType: 'practical',
        skillId: targetSkillId,
        skillName: skillDoc?.name || 'Coding',
        assessmentTitle: `${challenge.title} (Practical Sandbox)`,
        scorePercentage: score,
        passingScore: 100,
        issuedAt: new Date(),
        validUntil: new Date(Date.now() + CYCLE_DAYS * DAY_MS),
      });
    }
  }

  apiResponse(res, 200, true, sampleOnly ? 'Sample tests executed' : allPassed ? 'All Test Cases Passed! Hands-on Skill Verified!' : 'Some test cases failed. Please review.', {
    allPassed,
    sampleOnly: Boolean(sampleOnly),
    passedCount,
    totalTests,
    score,
    language,
    runner,
    certificate,
    testResults,
  });
});

module.exports = {
  getChallenges,
  getChallengeById,
  getLanguages,
  executeChallenge,
};
