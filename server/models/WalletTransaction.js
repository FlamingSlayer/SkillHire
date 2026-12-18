const mongoose = require('mongoose');

const walletTransactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['employer', 'worker', 'admin'],
      required: true,
    },
    type: {
      type: String,
      enum: ['topup', 'withdrawal'],
      required: true,
      index: true,
    },
    mode: {
      type: String,
      enum: ['razorpay', 'razorpayx', 'sandbox'],
      required: true,
    },
    status: {
      type: String,
      enum: ['created', 'queued', 'completed', 'failed'],
      default: 'created',
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [1, 'Amount must be positive'],
    },
    currency: {
      type: String,
      default: 'INR',
    },
    orderId: {
      type: String,
      unique: true,
      sparse: true,
    },
    paymentId: {
      type: String,
      unique: true,
      sparse: true,
    },
    payoutId: {
      type: String,
      unique: true,
      sparse: true,
    },
    destination: {
      type: String,
      default: '',
    },
    notes: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

walletTransactionSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('WalletTransaction', walletTransactionSchema);
