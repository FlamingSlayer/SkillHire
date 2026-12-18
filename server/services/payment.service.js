const crypto = require('node:crypto');
const EmployerProfile = require('../models/EmployerProfile');
const WorkerProfile = require('../models/WorkerProfile');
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
  const payload = typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody);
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
 * Create a Razorpay order when configured, or a sandbox order in non-production environments
 */
const createTopUpOrder = async ({ userId, amount: rawAmount }) => {
  const amount = validateAmount(rawAmount);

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
        amount: amount * 100, // Razorpay accepts paise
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
    return {
      mode: 'razorpay',
      orderId: order.id,
      amount,
      amountPaise: order.amount,
      currency: order.currency || 'INR',
      keyId,
    };
  }

  if (process.env.NODE_ENV === 'production') {
    const err = new Error('Live payment gateway keys are not configured in production.');
    err.statusCode = 503;
    throw err;
  }

  return {
    mode: 'sandbox',
    orderId: `order_sandbox_${crypto.randomUUID()}`,
    amount,
    amountPaise: amount * 100,
    currency: 'INR',
    keyId: null,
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
  amount: rawAmount,
}) => {
  const amount = validateAmount(rawAmount);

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

  const profile = await EmployerProfile.findOneAndUpdate(
    { userId },
    { $inc: { walletBalance: amount } },
    { new: true, upsert: true }
  );

  await createNotification(
    userId,
    'escrow-held',
    'Wallet Credited',
    `₹${amount} has been added to your SkillHire employer operating wallet.`,
    'escrow',
    userId
  );

  return {
    walletBalance: profile.walletBalance,
    credited: amount,
    mode: isRazorpayConfigured() ? 'razorpay' : 'sandbox',
    referenceId: paymentId || orderId,
  };
};

/**
 * Atomically deduct worker wallet balance for a payout withdrawal request
 */
const requestWorkerWithdrawal = async ({ userId, amount: rawAmount, destination = 'Bank / UPI' }) => {
  const amount = validateAmount(rawAmount);

  const updatedProfile = await WorkerProfile.findOneAndUpdate(
    { userId, walletBalance: { $gte: amount } },
    { $inc: { walletBalance: -amount } },
    { new: true }
  );

  if (!updatedProfile) {
    const err = new Error('Insufficient withdrawable wallet balance');
    err.statusCode = 400;
    throw err;
  }

  const referenceId = `payout_${crypto.randomBytes(6).toString('hex')}`;

  await createNotification(
    userId,
    'payment-released',
    'Withdrawal Initiated',
    `₹${amount} withdrawal to ${String(destination).slice(0, 60)} initiated (Ref: ${referenceId}).`,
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
  requestWorkerWithdrawal,
};
