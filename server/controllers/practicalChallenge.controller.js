const PracticalChallenge = require('../models/PracticalChallenge');
const WorkerSkill = require('../models/WorkerSkill');
const Skill = require('../models/Skill');
const { asyncHandler, apiResponse } = require('../utils/helpers');
const {
  getSupportedLanguages,
  executeChallengeSuite,
} = require('../services/codeRunner.service');

// Seed default practical challenges if collection is empty
const ensureSeedChallenges = async () => {
  const count = await PracticalChallenge.countDocuments();
  if (count > 0) return;

  const jsSkill = await Skill.findOne({ name: 'JavaScript' });
  const reactSkill = await Skill.findOne({ name: 'React' });

  const defaultChallenges = [
    {
      title: 'Group Anagrams & Frequency Count',
      skillId: jsSkill?._id || new (require('mongoose').Types.ObjectId)(),
      category: 'Development',
      difficulty: 'easy',
      instructions: `Write a function \`solution(words)\` that takes an array of strings and groups all anagrams together into separate arrays. The final grouped arrays should be sorted by their length in descending order.

Example:
Input: \`["eat", "tea", "tan", "ate", "nat", "bat"]\`
Output: \`[["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]\``,
      starterCode: `/**
 * Groups anagrams together
 * @param {string[]} words
 * @returns {string[][]}
 */
function solution(words) {
  // Your code here
  const map = {};
  for (const word of words) {
    const key = word.split('').sort().join('');
    if (!map[key]) map[key] = [];
    map[key].push(word);
  }
  return Object.values(map).sort((a, b) => b.length - a.length);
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
      title: 'Async Retry Function with Exponential Backoff',
      skillId: jsSkill?._id || new (require('mongoose').Types.ObjectId)(),
      category: 'Development',
      difficulty: 'medium',
      instructions: `Implement a resilient helper function \`solution(retries, attemptsNeeded)\` simulating a network request.
Return an object \`{ success: true, attemptsTaken: Number }\` if the operation succeeds within the allowed retries, or \`{ success: false, attemptsTaken: Number }\` if max retries are exceeded.`,
      starterCode: `/**
 * Simulates retry logic
 * @param {number} maxRetries
 * @param {number} attemptsNeeded
 * @returns {object}
 */
function solution(maxRetries, attemptsNeeded) {
  let attempts = 0;
  while (attempts < maxRetries) {
    attempts++;
    if (attempts >= attemptsNeeded) {
      return { success: true, attemptsTaken: attempts };
    }
  }
  return { success: false, attemptsTaken: attempts };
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
      skillId: jsSkill?._id || new (require('mongoose').Types.ObjectId)(),
      category: 'Development',
      difficulty: 'hard',
      instructions: `Write a function \`solution(obj)\` that flattens a deeply nested object using dot notation for keys.

Example:
Input: \`{ user: { profile: { name: "Alex", age: 24 } }, active: true }\`
Output: \`{ "user.profile.name": "Alex", "user.profile.age": 24, "active": true }\``,
      starterCode: `/**
 * Flattens deeply nested object using dot notation
 * @param {object} obj
 * @returns {object}
 */
function solution(obj) {
  const result = {};
  function recurse(curr, prefix = '') {
    for (const key of Object.keys(curr)) {
      const val = curr[key];
      const newKey = prefix ? \`\${prefix}.\${key}\` : key;
      if (typeof val === 'object' && val !== null && !Array.isArray(val)) {
        recurse(val, newKey);
      } else {
        result[newKey] = val;
      }
    }
  }
  recurse(obj);
  return result;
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
  ];

  await PracticalChallenge.insertMany(defaultChallenges);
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
  const { code, language = 'javascript' } = req.body;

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

  let suiteResult;
  try {
    suiteResult = await executeChallengeSuite({
      code,
      functionName: challenge.functionName,
      testCases: challenge.testCases,
      language,
    });
  } catch (execError) {
    return apiResponse(res, execError.statusCode || 400, false, execError.message);
  }

  const { allPassed, passedCount, totalTests, score, testResults, runner } = suiteResult;

  // If passed 100%, award Level 3 Practical Verification badge to worker!
  if (allPassed && req.user.role === 'worker') {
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
          },
          $setOnInsert: {
            proficiencyLevel: 'intermediate',
          },
        },
        { upsert: true }
      );
    }
  }

  apiResponse(res, 200, true, allPassed ? 'All Test Cases Passed! Hands-on Skill Verified!' : 'Some test cases failed. Please review.', {
    allPassed,
    passedCount,
    totalTests,
    score,
    language,
    runner,
    testResults,
  });
});

module.exports = {
  getChallenges,
  getChallengeById,
  getLanguages,
  executeChallenge,
};
