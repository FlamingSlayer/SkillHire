const Escrow = require('../models/Escrow');
const EmployerProfile = require('../models/EmployerProfile');
const WorkerProfile = require('../models/WorkerProfile');
const Job = require('../models/Job');
const JobAssignment = require('../models/JobAssignment');
const Dispute = require('../models/Dispute');
const { createNotification } = require('./notification.service');

/**
 * Lock funds in escrow when a job is assigned or flash task accepted
 */
const holdEscrow = async (jobId, employerId, workerId, rawAmount) => {
  try {
    const amount = Number(rawAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      const err = new Error('Escrow amount must be a positive number');
      err.statusCode = 400;
      throw err;
    }

    const isProd = process.env.NODE_ENV === 'production';

    if (isProd) {
      // Production: never invent balances or bypass insufficient funds
      const updatedEmployer = await EmployerProfile.findOneAndUpdate(
        { userId: employerId, walletBalance: { $gte: amount } },
        { $inc: { walletBalance: -amount, escrowHeld: amount } },
        { returnDocument: 'after' }
      );
      if (!updatedEmployer) {
        const err = new Error(
          `Insufficient employer wallet balance (₹${amount} required). Please credit your wallet before assigning work.`
        );
        err.statusCode = 400;
        throw err;
      }
    } else {
      let employerProfile = await EmployerProfile.findOne({ userId: employerId });
      if (!employerProfile) {
        employerProfile = await EmployerProfile.create({ userId: employerId, walletBalance: 50000 });
      }

      // Auto-topup only for local/non-production demo convenience
      if (employerProfile.walletBalance < amount) {
        employerProfile.walletBalance += amount + 10000;
        await employerProfile.save();
      }

      employerProfile.walletBalance = Math.max(0, employerProfile.walletBalance - amount);
      employerProfile.escrowHeld = (employerProfile.escrowHeld || 0) + amount;
      await employerProfile.save();
    }

    // Update worker's incoming escrow held
    await WorkerProfile.findOneAndUpdate(
      { userId: workerId },
      { $inc: { escrowHeld: amount } },
      { upsert: true }
    );

    // Auto-release window is 48 hours after deadline/submission
    const autoReleaseAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
    const jobDoc = await Job.findById(jobId).select('milestones');
    const hasMilestones = Array.isArray(jobDoc?.milestones) && jobDoc.milestones.length > 0;

    let escrow;
    if (hasMilestones) {
      const records = jobDoc.milestones.map((m, idx) => ({
        jobId,
        employerId,
        workerId,
        amount: m.amount,
        status: 'held',
        autoReleaseAt,
        milestoneIndex: idx,
        milestoneTitle: m.title,
        notes: `Milestone ${idx + 1} (${m.title}) locked in escrow`,
      }));
      const created = await Escrow.insertMany(records);
      escrow = created[0];
    } else {
      escrow = await Escrow.create({
        jobId,
        employerId,
        workerId,
        amount,
        status: 'held',
        autoReleaseAt,
        notes: `Funds securely locked in escrow for job ${jobId}`,
      });
    }

    await Job.findByIdAndUpdate(jobId, { escrowStatus: 'held' });

    // Notify worker
    await createNotification(
      workerId,
      'escrow-held',
      'Escrow Funded',
      hasMilestones
        ? `₹${amount} across ${jobDoc.milestones.length} milestones has been securely locked in escrow.`
        : `₹${amount} has been securely locked in escrow for this project. Safe to begin work!`,
      'job',
      jobId
    );

    return escrow;
  } catch (error) {
    console.error('Error holding escrow:', error);
    throw error;
  }
};

const settleSingleEscrowRecord = async (escrow) => {
  const { employerId, workerId: escrowWorkerId, amount, jobId, milestoneIndex } = escrow;

  const employerProfile = await EmployerProfile.findOne({ userId: employerId });
  if (employerProfile) {
    employerProfile.escrowHeld = Math.max(0, (employerProfile.escrowHeld || 0) - amount);
    await employerProfile.save();
  }

  let workerProfile = await WorkerProfile.findOne({ userId: escrowWorkerId });
  if (!workerProfile) {
    workerProfile = await WorkerProfile.create({ userId: escrowWorkerId });
  }
  workerProfile.escrowHeld = Math.max(0, (workerProfile.escrowHeld || 0) - amount);
  workerProfile.walletBalance = (workerProfile.walletBalance || 0) + amount;
  await workerProfile.save();

  if (milestoneIndex !== null && milestoneIndex !== undefined) {
    await Job.updateOne(
      { _id: jobId },
      {
        $set: {
          [`milestones.${milestoneIndex}.status`]: 'released',
          [`milestones.${milestoneIndex}.releasedAt`]: new Date(),
        },
      }
    );
  }
};

/**
 * Release a specific milestone escrow payout to worker
 */
const releaseMilestoneEscrow = async (jobId, workerId, milestoneIndex) => {
  const idx = Number(milestoneIndex);
  if (!Number.isInteger(idx) || idx < 0) {
    const err = new Error('Invalid milestone index');
    err.statusCode = 400;
    throw err;
  }

  const query = { jobId, milestoneIndex: idx, status: 'held' };
  if (workerId) query.workerId = workerId;

  const escrow = await Escrow.findOneAndUpdate(
    query,
    { $set: { status: 'released', releasedAt: new Date() } },
    { returnDocument: 'after' }
  );
  if (!escrow) return null;

  await settleSingleEscrowRecord(escrow);

  const remainingHeld = await Escrow.countDocuments({
    jobId,
    status: { $in: ['held', 'disputed'] },
  });
  if (remainingHeld === 0) {
    await Job.findByIdAndUpdate(jobId, { escrowStatus: 'released' });
  }

  await createNotification(
    escrow.workerId,
    'payment-released',
    'Milestone Payout Released!',
    `₹${escrow.amount} for milestone "${escrow.milestoneTitle || `#${idx + 1}`}" has been added to your wallet.`,
    'escrow',
    jobId
  );

  return escrow;
};

/**
 * Release all remaining held escrow payouts for a job/worker upon deliverable approval
 */
const releaseEscrow = async (jobId, workerId = null, { includeDisputed = false } = {}) => {
  try {
    const query = {
      jobId,
      status: includeDisputed ? { $in: ['held', 'disputed'] } : 'held',
    };
    if (workerId) query.workerId = workerId;

    const releasedList = [];
    while (true) {
      const escrow = await Escrow.findOneAndUpdate(
        query,
        { $set: { status: 'released', releasedAt: new Date() } },
        { returnDocument: 'after' }
      );
      if (!escrow) break;
      await settleSingleEscrowRecord(escrow);
      releasedList.push(escrow);
    }

    if (releasedList.length === 0) return null;

    const remainingHeld = await Escrow.countDocuments({
      jobId,
      status: { $in: ['held', 'disputed'] },
    });
    if (remainingHeld === 0) {
      await Job.findByIdAndUpdate(jobId, { escrowStatus: 'released' });
    }

    const totalReleased = releasedList.reduce((sum, e) => sum + e.amount, 0);
    await createNotification(
      releasedList[0].workerId,
      'payment-released',
      'Payment Released!',
      `₹${totalReleased} from Smart Escrow has been added to your wallet balance.`,
      'escrow',
      jobId
    );

    return releasedList[0];
  } catch (error) {
    console.error('Error releasing escrow:', error);
    throw error;
  }
};

/**
 * Refund escrow back to employer (in case of cancelled job or dispute)
 */
const refundEscrow = async (jobId, reason = 'Job cancelled or dispute resolved in favor of employer', workerId = null) => {
  try {
    const query = { jobId, status: { $in: ['held', 'disputed'] } };
    if (workerId) query.workerId = workerId;

    // Atomically claim each held/disputed escrow one by one to prevent double refunds
    const refundedEscrows = [];
    while (true) {
      const escrow = await Escrow.findOneAndUpdate(
        query,
        { $set: { status: 'refunded', notes: reason } },
        { returnDocument: 'after' }
      );
      if (!escrow) break;
      refundedEscrows.push(escrow);

      const { employerId, workerId: escrowWorkerId, amount } = escrow;

      const employerProfile = await EmployerProfile.findOne({ userId: employerId });
      if (employerProfile) {
        employerProfile.escrowHeld = Math.max(0, (employerProfile.escrowHeld || 0) - amount);
        employerProfile.walletBalance = (employerProfile.walletBalance || 0) + amount;
        await employerProfile.save();
      }

      const workerProfile = await WorkerProfile.findOne({ userId: escrowWorkerId });
      if (workerProfile) {
        workerProfile.escrowHeld = Math.max(0, (workerProfile.escrowHeld || 0) - amount);
        await workerProfile.save();
      }

      await createNotification(
        employerId,
        'escrow-refunded',
        'Escrow Refunded',
        `₹${amount} has been refunded to your wallet balance. ${reason}`,
        'escrow',
        jobId
      );
    }

    if (refundedEscrows.length === 0) return null;

    const escrows = refundedEscrows;

    const remainingHeld = await Escrow.countDocuments({
      jobId,
      status: { $in: ['held', 'disputed'] },
    });
    if (remainingHeld === 0) {
      await Job.findByIdAndUpdate(jobId, { escrowStatus: 'refunded' });
    }

    return escrows.length === 1 ? escrows[0] : escrows;
  } catch (error) {
    console.error('Error refunding escrow:', error);
    throw error;
  }
};

/**
 * Automatically release held escrows whose 48-hour protection window has elapsed without an active dispute
 */
const processAutoReleaseEscrows = async (now = new Date()) => {
  const overdueEscrows = await Escrow.find({
    status: 'held',
    autoReleaseAt: { $lte: now },
  }).limit(50);

  let releasedCount = 0;
  for (const escrow of overdueEscrows) {
    const activeDispute = await Dispute.exists({
      jobId: escrow.jobId,
      status: { $in: ['open', 'investigating'] },
    });
    if (activeDispute) continue;

    const released = await releaseEscrow(escrow.jobId, escrow.workerId);
    if (!released) continue;

    releasedCount++;

    await JobAssignment.findOneAndUpdate(
      { jobId: escrow.jobId, workerId: escrow.workerId, status: { $ne: 'completed' } },
      { status: 'completed', completedAt: new Date() }
    );

    const remainingActive = await JobAssignment.countDocuments({
      jobId: escrow.jobId,
      status: { $ne: 'completed' },
    });
    if (remainingActive === 0) {
      await Job.findByIdAndUpdate(escrow.jobId, { status: 'completed' });
    }
  }

  return releasedCount;
};

let autoReleaseTimer = null;

/**
 * Start background scheduler checking due escrow auto-releases
 */
const startEscrowScheduler = (intervalMs = 15 * 60 * 1000) => {
  if (autoReleaseTimer) return autoReleaseTimer;
  autoReleaseTimer = setInterval(() => {
    processAutoReleaseEscrows().catch((err) => {
      console.warn('Escrow auto-release check error:', err.message);
    });
  }, intervalMs);
  if (typeof autoReleaseTimer.unref === 'function') {
    autoReleaseTimer.unref();
  }
  return autoReleaseTimer;
};

module.exports = {
  holdEscrow,
  releaseEscrow,
  releaseMilestoneEscrow,
  refundEscrow,
  processAutoReleaseEscrows,
  startEscrowScheduler,
};
