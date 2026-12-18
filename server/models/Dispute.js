const mongoose = require('mongoose');

const disputeSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    raisedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    againstUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reason: {
      type: String,
      required: [true, 'Dispute reason is required'],
      enum: [
        'unfair-feedback',
        'incomplete-work',
        'non-payment',
        'scope-change',
        'communication-issues',
        'quality-dispute',
        'deadline-dispute',
        'other',
      ],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    evidence: [
      {
        type: { type: String, enum: ['link', 'screenshot', 'document'] },
        url: { type: String },
        label: { type: String, default: '' },
      },
    ],
    status: {
      type: String,
      enum: ['open', 'investigating', 'resolved', 'dismissed'],
      default: 'open',
    },
    resolution: {
      type: String,
      default: '',
    },
    adminNotes: {
      type: String,
      default: '',
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    resolvedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

disputeSchema.index({ status: 1, createdAt: -1 });
disputeSchema.index({ raisedBy: 1 });
disputeSchema.index({ jobId: 1 });

module.exports = mongoose.model('Dispute', disputeSchema);
