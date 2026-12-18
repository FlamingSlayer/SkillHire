const mongoose = require('mongoose');

const escrowSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
      index: true,
    },
    employerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    workerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: [true, 'Escrow amount is required'],
      min: [0, 'Amount cannot be negative'],
    },
    currency: {
      type: String,
      default: '₹',
    },
    status: {
      type: String,
      enum: ['held', 'released', 'disputed', 'refunded'],
      default: 'held',
      index: true,
    },
    heldAt: {
      type: Date,
      default: Date.now,
    },
    releasedAt: {
      type: Date,
    },
    autoReleaseAt: {
      type: Date,
    },
    notes: {
      type: String,
      default: 'Funds locked in SkillHire Smart Escrow upon assignment',
    },
    milestoneIndex: {
      type: Number,
      default: null,
    },
    milestoneTitle: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Escrow', escrowSchema);
