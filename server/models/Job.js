const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    employerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    requiredSkills: [
      {
        skillId: { type: mongoose.Schema.Types.ObjectId, ref: 'Skill', required: true },
        level: {
          type: String,
          enum: ['beginner', 'intermediate', 'advanced', 'expert'],
          default: 'intermediate',
        },
      },
    ],
    category: {
      type: String,
      default: 'Development',
    },
    type: {
      type: String,
      enum: ['micro', 'short-term', 'project-based'],
      default: 'short-term',
    },
    duration: {
      type: String, // e.g., "3 days", "2 weeks"
      required: [true, 'Duration is required'],
    },
    estimatedHours: {
      type: Number,
      default: 0,
    },
    budget: {
      type: Number,
      required: [true, 'Budget is required'],
      min: [0, 'Budget cannot be negative'],
    },
    currency: {
      type: String,
      default: '₹',
    },
    deadline: {
      type: Date,
    },
    workersNeeded: {
      type: Number,
      default: 1,
      min: 1,
    },
    workType: {
      type: String,
      enum: ['remote', 'onsite', 'hybrid'],
      default: 'remote',
    },
    location: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['open', 'in-progress', 'completed', 'cancelled'],
      default: 'open',
    },
    assessmentRequired: {
      type: Boolean,
      default: false,
    },
    requireVerifiedSkills: {
      type: Boolean,
      default: false,
    },
    assessmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Assessment',
    },
    visibility: {
      type: String,
      enum: ['public', 'private', 'invite-only'],
      default: 'public',
    },
    applicantCount: {
      type: Number,
      default: 0,
    },
    hiredCount: {
      type: Number,
      default: 0,
    },
    // Flash Task & Escrow fields
    isFlash: {
      type: Boolean,
      default: false,
    },
    urgency: {
      type: String,
      enum: ['normal', 'urgent', 'flash'],
      default: 'normal',
    },
    durationHours: {
      type: Number,
      default: 24,
    },
    expiresAt: {
      type: Date,
    },
    escrowStatus: {
      type: String,
      enum: ['none', 'held', 'released', 'disputed', 'refunded'],
      default: 'none',
    },
    milestones: [
      {
        title: { type: String, required: true, trim: true },
        percentage: { type: Number, required: true, min: 1, max: 100 },
        amount: { type: Number, required: true, min: 1 },
        status: {
          type: String,
          enum: ['pending', 'released'],
          default: 'pending',
        },
        releasedAt: { type: Date },
      },
    ],
    maxRevisions: {
      type: Number,
      default: 2,
      min: 0,
      max: 20,
    },
    revisionsUsed: {
      type: Number,
      default: 0,
      min: 0,
    },
    billingType: {
      type: String,
      enum: ['fixed', 'hourly'],
      default: 'fixed',
    },
    hourlyRate: {
      type: Number,
      default: 0,
      min: 0,
    },
    weeklyHourCap: {
      type: Number,
      default: 0,
      min: 0,
    },
    changeRequests: [
      {
        title: { type: String, required: true, trim: true },
        description: { type: String, default: '' },
        amount: { type: Number, required: true, min: 1 },
        requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    attachments: [
      {
        url: { type: String, required: true },
        originalName: { type: String, default: 'spec-file' },
        mimeType: { type: String, default: 'application/octet-stream' },
        size: { type: Number, default: 0 },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Index for efficient searching
jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index({ employerId: 1 });
jobSchema.index({ 'requiredSkills.skillId': 1 });

module.exports = mongoose.model('Job', jobSchema);
