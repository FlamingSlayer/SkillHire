const crypto = require('crypto');

const DAY_MS = 24 * 60 * 60 * 1000;
const CYCLE_DAYS = 14;
const WINDOW_DAYS = 7;
const QUESTIONS_PER_ATTEMPT = 25;
const MAX_RETAKES = 2;
const MAX_ATTEMPTS_PER_CYCLE = 1 + MAX_RETAKES;

const seededShuffle = (items, seedStr) => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const hash = crypto.createHash('sha256').update(`${seedStr}:${i}`).digest();
    const j = hash.readUInt32BE(0) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const pickBalancedQuestions = (questions, limit, seed) => {
  if (questions.length <= limit) {
    return seededShuffle(questions, seed);
  }
  const byDiff = { easy: [], medium: [], hard: [] };
  questions.forEach((q) => {
    const d = ['easy', 'medium', 'hard'].includes(q.difficulty) ? q.difficulty : 'medium';
    byDiff[d].push(q);
  });

  const target = { easy: 8, medium: 11, hard: 6 };
  const picked = [];
  const usedIds = new Set();

  for (const diff of ['easy', 'medium', 'hard']) {
    const pool = seededShuffle(byDiff[diff], `${seed}:diff-${diff}`);
    const take = pool.slice(0, Math.min(target[diff], pool.length));
    take.forEach((q) => {
      picked.push(q);
      usedIds.add(q._id.toString());
    });
  }

  if (picked.length < limit) {
    const remaining = seededShuffle(
      questions.filter((q) => !usedIds.has(q._id.toString())),
      `${seed}:rest`
    );
    picked.push(...remaining.slice(0, limit - picked.length));
  }

  return seededShuffle(picked.slice(0, limit), `${seed}:final`);
};

const pickQuestionsForUser = (
  questions,
  workerId,
  assessmentId,
  cycleNumber,
  attemptNumber = 1,
  limit = QUESTIONS_PER_ATTEMPT
) => {
  const seed = `${workerId}:${assessmentId}:cycle-${cycleNumber}:att-${attemptNumber}`;
  const selected = pickBalancedQuestions(questions, Math.min(limit, questions.length), seed);

  const optionOrders = selected.map((q) => {
    const indices = q.options.map((_, idx) => idx);
    return {
      questionId: q._id,
      order: seededShuffle(indices, `${seed}:q-${q._id}`),
    };
  });

  return { selected, optionOrders };
};

const applyOptionOrder = (questionObj, order) => {
  if (!Array.isArray(order) || order.length !== questionObj.options.length) {
    return questionObj;
  }
  return {
    ...questionObj,
    options: order.map((origIdx) => questionObj.options[origIdx]),
  };
};

const generateCertificateId = (skillName = 'SKL') => {
  const code = String(skillName)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4) || 'SKL';
  const year = new Date().getUTCFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SH-${code}-${year}-${suffix}`;
};

const computeCycleState = (workerSkill, now = Date.now()) => {
  const createdMs = workerSkill.createdAt ? new Date(workerSkill.createdAt).getTime() : now;
  const dueAt = workerSkill.cycleDueAt
    ? new Date(workerSkill.cycleDueAt)
    : new Date(createdMs + WINDOW_DAYS * DAY_MS);
  const nextCycleAt = workerSkill.nextCycleAt ? new Date(workerSkill.nextCycleAt) : null;
  const cycleNumber = workerSkill.cycleNumber || 1;

  if (nextCycleAt && nextCycleAt.getTime() > now) {
    return {
      cycleNumber,
      status: 'completed',
      dueAt,
      nextCycleAt,
      daysRemaining: Math.ceil((nextCycleAt.getTime() - now) / DAY_MS),
    };
  }

  if (now > dueAt.getTime()) {
    return {
      cycleNumber,
      status: 'overdue',
      dueAt,
      nextCycleAt,
      daysRemaining: 0,
      daysOverdue: Math.ceil((now - dueAt.getTime()) / DAY_MS),
    };
  }

  return {
    cycleNumber,
    status: 'pending',
    dueAt,
    nextCycleAt,
    daysRemaining: Math.max(1, Math.ceil((dueAt.getTime() - now) / DAY_MS)),
  };
};

const advanceCycleAfterPass = (now = Date.now()) => {
  const nextCycleAt = new Date(now + CYCLE_DAYS * DAY_MS);
  const cycleDueAt = new Date(nextCycleAt.getTime() + WINDOW_DAYS * DAY_MS);
  return {
    lastVerifiedAt: new Date(now),
    cycleStartAt: nextCycleAt,
    cycleDueAt,
    nextCycleAt,
  };
};

module.exports = {
  DAY_MS,
  CYCLE_DAYS,
  WINDOW_DAYS,
  QUESTIONS_PER_ATTEMPT,
  MAX_RETAKES,
  MAX_ATTEMPTS_PER_CYCLE,
  pickQuestionsForUser,
  applyOptionOrder,
  generateCertificateId,
  computeCycleState,
  advanceCycleAfterPass,
};
