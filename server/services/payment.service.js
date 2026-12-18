const crypto = require('node:crypto');
const EmployerProfile = require('../models/EmployerProfile');
const WorkerProfile = require('../models/WorkerProfile');
const WalletTransaction = require('../models/WalletTransaction');
const { createNotification } = require('./notification.service');

const MIN_TOPUP_INR = 100;
const MAX_TOPUP_INR = 500000;

const isRazorpayConfigured = () =>
  Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

const getGatewayStatus = () => {
  const configured = isRazorpayConfigured();
  return {
    gateway: configured ? 'razorpay' : 'sandbox',
    configured,
    keyId: configured ? process.env.RAZORPAY_KEY_ID : null,
    currency: 'INR',
    symbol: '₹',
    sandboxAllowed: !configured && process.env.NODE_ENV !== 'production',
  };
};

const safeHexCompare = (expectedHex, providedHex) => {
  if (typeof expectedHex !== 'string' || typeof providedHex !== 'string') return false;
  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  const providedBuf = Buffer.from(providedHex, 'utf8');
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
};

const computeHmacSha256 = (payload, secret) =>
  crypto.createHmac('sha256', secret).update(payload).digest('hex');

const verifyRazorpaySignature = ({
  orderId,
  paymentId,
  signature,
  secret = process.env.RAZORPAY_KEY_SECRET,
}) => {
  if (!secret || !orderId || !paymentId || !signature) return false;
  const expected = computeHmacSha256(`${orderId}|${paymentId}`, secret);
  return safeHexCompare(expected, String(signature).trim());
};

const verifyWebhookSignature = (
  rawBody,
  signatureHeader,
  secret = process.env.RAZORPAY_WEBHOOK_SECRET
) => {
  if (!secret || !rawBody || !signatureHeader) return false;
  const payload = Buffer.isBuffer(rawBody)
    ? rawBody
    : typeof rawBody === 'string'
      ? rawBody
      : JSON.stringify(rawBody);
  const expected = computeHmacSha256(payload, secret);
  return safeHexCompare(expected, String(signatureHeader).trim());
};

const validateAmount = (rawAmount) => {
  const amount = Number(rawAmount);
  if (!Number.isFinite(amount) || amount < MIN_TOPUP_INR || amount > MAX_TOPUP_INR) {
    const err = new Error(`Amount must be between ₹${MIN_TOPUP_INR} and ₹${MAX_TOPUP_INR}`);
    err.statusCode = 400;
    throw err;
  }
  return Math.round(amount);
};

/**
 * Create a Razorpay order when configured (or sandbox order in non-production) and persist authoritative amount
 */
const createTopUpOrder = async ({ userId, role = 'employer', amount: rawAmount }) => {
  const amount = validateAmount(rawAmount);
  let orderResult;

  if (isRazorpayConfigured()) {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify({
        amount: amount * 100,
        currency: 'INR',
        receipt: `sh_${String(userId).slice(-8)}_${Date.now()}`,
        notes: { userId: String(userId), purpose: 'employer_wallet_topup' },
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      const err = new Error(`Razorpay order creation failed: ${text.slice(0, 200)}`);
      err.statusCode = 502;
      throw err;
    }

    const order = await response.json();
    orderResult = {
      mode: 'razorpay',
      orderId: order.id,
      amount,
      amountPaise: order.amount,
      currency: order.currency || 'INR',
      keyId,
    };
  } else {
    if (process.env.NODE_ENV === 'production') {
      const err = new Error('Live payment gateway keys are not configured in production.');
      err.statusCode = 503;
      throw err;
    }

    orderResult = {
      mode: 'sandbox',
      orderId: `order_sandbox_${crypto.randomUUID()}`,
      amount,
      amountPaise: amount * 100,
      currency: 'INR',
      keyId: null,
    };
  }

  await WalletTransaction.create({
    userId,
    role,
    type: 'topup',
    mode: orderResult.mode,
    status: 'created',
    amount,
    currency: orderResult.currency,
    orderId: orderResult.orderId,
    notes: 'Employer wallet top-up order initiated',
  });

  return orderResult;
};

/**
 * Idempotently finalize a top-up order using the server-stored transaction amount
 */
const settleTopUpTransaction = async ({ orderId, paymentId, userId = null, source = 'client' }) => {
  const existingTx = await WalletTransaction.findOne({
    orderId,
    type: 'topup',
    ...(userId ? { userId } : {}),
  });

  if (!existingTx) {
    const err = new Error('Top-up order not found');
    err.statusCode = 404;
    throw err;
  }

  if (existingTx.status === 'completed') {
    const profile = await EmployerProfile.findOne({ userId: existingTx.userId });
    return {
      alreadyProcessed: true,
      walletBalance: profile?.walletBalance ?? 0,
      credited: existingTx.amount,
      mode: existingTx.mode,
      referenceId: existingTx.paymentId || existingTx.orderId,
    };
  }

  const claimed = await WalletTransaction.findOneAndUpdate(
    { _id: existingTx._id, status: 'created' },
    {
      $set: {
        status: 'completed',
        ...(paymentId ? { paymentId } : {}),
        notes: `Credited via ${source}`,
      },
    },
    { returnDocument: 'after' }
  );

  if (!claimed) {
    const profile = await EmployerProfile.findOne({ userId: existingTx.userId });
    return {
      alreadyProcessed: true,
      walletBalance: profile?.walletBalance ?? 0,
      credited: existingTx.amount,
      mode: existingTx.mode,
      referenceId: existingTx.paymentId || existingTx.orderId,
    };
  }

  const profile = await EmployerProfile.findOneAndUpdate(
    { userId: claimed.userId },
    { $inc: { walletBalance: claimed.amount } },
    { returnDocument: 'after', upsert: true }
  );

  await createNotification(
    claimed.userId,
    'escrow-held',
    'Wallet Credited',
    `₹${claimed.amount} has been added to your SkillHire employer operating wallet.`,
    'escrow',
    claimed.userId
  );

  return {
    alreadyProcessed: false,
    walletBalance: profile.walletBalance,
    credited: claimed.amount,
    mode: claimed.mode,
    referenceId: claimed.paymentId || claimed.orderId,
  };
};

/**
 * Verify payment signature (or sandbox token in dev) and atomically credit employer wallet
 */
const verifyAndCreditTopUp = async ({
  userId,
  orderId,
  paymentId,
  signature,
}) => {
  if (!orderId || typeof orderId !== 'string') {
    const err = new Error('orderId is required');
    err.statusCode = 400;
    throw err;
  }

  if (isRazorpayConfigured()) {
    const valid = verifyRazorpaySignature({ orderId, paymentId, signature });
    if (!valid) {
      const err = new Error('Invalid payment signature');
      err.statusCode = 400;
      throw err;
    }
  } else {
    if (process.env.NODE_ENV === 'production') {
      const err = new Error('Live payment gateway keys are not configured in production.');
      err.statusCode = 503;
      throw err;
    }
    if (!orderId.startsWith('order_sandbox_')) {
      const err = new Error('Invalid sandbox order reference');
      err.statusCode = 400;
      throw err;
    }
  }

  return settleTopUpTransaction({
    orderId,
    paymentId: paymentId || `pay_sandbox_${Date.now()}`,
    userId,
    source: isRazorpayConfigured() ? 'razorpay-checkout' : 'sandbox-checkout',
  });
};

/**
 * Process Razorpay webhook events using raw-body HMAC verification
 */
const handleRazorpayWebhook = async (rawBody, signatureHeader) => {
  if (!process.env.RAZORPAY_WEBHOOK_SECRET) {
    const err = new Error('RAZORPAY_WEBHOOK_SECRET is not configured');
    err.statusCode = 503;
    throw err;
  }

  const valid = verifyWebhookSignature(rawBody, signatureHeader);
  if (!valid) {
    const err = new Error('Invalid webhook signature');
    err.statusCode = 400;
    throw err;
  }

  const payload = JSON.parse(Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody));
  const event = payload?.event;

  if (event === 'payment.captured') {
    const entity = payload?.payload?.payment?.entity;
    const orderId = entity?.order_id;
    const paymentId = entity?.id;
    if (orderId) {
      const result = await settleTopUpTransaction({
        orderId,
        paymentId,
        source: 'razorpay-webhook',
      });
      return { event, handled: true, result };
    }
  }

  if (event === 'payment.failed') {
    const entity = payload?.payload?.payment?.entity;
    if (entity?.order_id) {
      await WalletTransaction.findOneAndUpdate(
        { orderId: entity.order_id, status: 'created' },
        { $set: { status: 'failed', paymentId: entity.id, notes: entity.error_description || 'Payment failed' } }
      );
      return { event, handled: true };
    }
  }

  if (event === 'payout.processed' || event === 'payout.reversed') {
    const entity = payload?.payload?.payout?.entity;
    const payoutId = entity?.id;
    if (payoutId) {
      if (event === 'payout.processed') {
        await WalletTransaction.findOneAndUpdate(
          { payoutId, type: 'withdrawal', status: 'queued' },
          { $set: { status: 'completed', notes: 'Payout settled via RazorpayX webhook' } }
        );
      } else {
        const failedTx = await WalletTransaction.findOneAndUpdate(
          { payoutId, type: 'withdrawal', status: { $in: ['queued', 'completed'] } },
          { $set: { status: 'failed', notes: 'Payout reversed; amount returned to worker wallet' } },
          { returnDocument: 'after' }
        );
        if (failedTx) {
          await WorkerProfile.findOneAndUpdate(
            { userId: failedTx.userId },
            { $inc: { walletBalance: failedTx.amount } }
          );
          await createNotification(
            failedTx.userId,
            'payment-released',
            'Payout Reversed',
            `₹${failedTx.amount} payout (${payoutId}) was reversed and returned to your wallet balance.`,
            'escrow',
            failedTx.userId
          );
        }
      }
      return { event, handled: true };
    }
  }

  return { event: event || 'unknown', handled: false };
};

/**
 * Atomically deduct worker wallet balance and create withdrawal audit record
 */
const requestWorkerWithdrawal = async ({ userId, amount: rawAmount, destination = 'Verified Bank / UPI' }) => {
  const amount = validateAmount(rawAmount);
  const cleanDestination = String(destination || 'Verified Bank / UPI').trim().slice(0, 80);

  if (process.env.NODE_ENV === 'production' && !isRazorpayConfigured()) {
    const err = new Error('Live payment gateway keys are not configured for production payouts.');
    err.statusCode = 503;
    throw err;
  }

  const updatedProfile = await WorkerProfile.findOneAndUpdate(
    { userId, walletBalance: { $gte: amount } },
    { $inc: { walletBalance: -amount } },
    { returnDocument: 'after' }
  );

  if (!updatedProfile) {
    const err = new Error('Insufficient withdrawable wallet balance');
    err.statusCode = 400;
    throw err;
  }

  const referenceId = `payout_${crypto.randomBytes(6).toString('hex')}`;
  const mode = isRazorpayConfigured() ? 'razorpay' : 'sandbox';
  const status = isRazorpayConfigured() ? 'queued' : 'completed';

  await WalletTransaction.create({
    userId,
    role: 'worker',
    type: 'withdrawal',
    mode,
    status,
    amount,
    currency: 'INR',
    payoutId: referenceId,
    destination: cleanDestination,
    notes: status === 'queued' ? 'Queued for bank/UPI payout settlement' : 'Completed in sandbox mode',
  });

  await createNotification(
    userId,
    'payment-released',
    'Withdrawal Initiated',
    `₹${amount} withdrawal to ${cleanDestination} initiated (Ref: ${referenceId}).`,
    'escrow',
    userId
  );

  return {
    walletBalance: updatedProfile.walletBalance,
    withdrawn: amount,
    referenceId,
    status: isRazorpayConfigured() ? 'queued-gateway' : 'sandbox-processed',
  };
};

const getWalletTransactions = async (userId, limit = 25) => {
  return WalletTransaction.find({ userId }).sort({ createdAt: -1 }).limit(limit);
};

module.exports = {
  MIN_TOPUP_INR,
  MAX_TOPUP_INR,
  isRazorpayConfigured,
  getGatewayStatus,
  computeHmacSha256,
  verifyRazorpaySignature,
  verifyWebhookSignature,
  createTopUpOrder,
  verifyAndCreditTopUp,
  handleRazorpayWebhook,
  requestWorkerWithdrawal,
  getWalletTransactions,
};
