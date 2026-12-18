const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    workerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['applied', 'under-review', 'shortlisted', 'interviewing', 'offer-sent', 'assessment', 'selected', 'rejected'],
      default: 'applied',
    },
    employerNotes: {
      type: String,
      maxlength: 1000,
      default: '',
    },
    proposedRate: {
      type: Number,
      default: null,
      min: 0,
    },
    proposedTimeline: {
      type: String,
      maxlength: 100,
      default: '',
    },
    proposedMilestones: [
      {
        title: { type: String, trim: true },
        percentage: { type: Number, min: 1, max: 100 },
      },
    ],
    counterOffer: {
      rate: { type: Number, default: null },
      timeline: { type: String, default: '' },
      note: { type: String, default: '' },
      status: { type: String, enum: ['none', 'pending', 'accepted', 'declined'], default: 'none' },
      offeredAt: { type: Date, default: null },
    },
    coverNote: {
      type: String,
      maxlength: [1000, 'Cover note cannot exceed 1000 characters'],
      default: '',
    },
    matchScore: {
      type: Number,
      default: 0,
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// A worker can apply only once per job
applicationSchema.index({ jobId: 1, workerId: 1 }, { unique: true });

module.exports = mongoose.model('Application', applicationSchema);
