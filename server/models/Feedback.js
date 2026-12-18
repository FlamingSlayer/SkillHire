const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    fromUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    toUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['employer-to-worker', 'worker-to-employer'],
      required: true,
    },

    // Employer → Worker ratings
    technicalSkill: { type: Number, min: 1, max: 5 },
    qualityOfWork: { type: Number, min: 1, max: 5 },
    communication: { type: Number, min: 1, max: 5 },
    timeliness: { type: Number, min: 1, max: 5 },
    problemSolving: { type: Number, min: 1, max: 5 },
    professionalism: { type: Number, min: 1, max: 5 },

    // Worker → Employer ratings
    jobDescriptionAccuracy: { type: Number, min: 1, max: 5 },
    employerCommunication: { type: Number, min: 1, max: 5 },
    paymentReliability: { type: Number, min: 1, max: 5 },
    employerProfessionalism: { type: Number, min: 1, max: 5 },

    // Common
    overallRating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    writtenFeedback: {
      type: String,
      maxlength: [2000, 'Feedback cannot exceed 2000 characters'],
      default: '',
    },
    // Dual-blind review fields (hidden until both parties submit)
    isRevealed: {
      type: Boolean,
      default: false,
    },
    revealedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

// One feedback per user per job per direction
feedbackSchema.index({ jobId: 1, fromUserId: 1, toUserId: 1 }, { unique: true });

module.exports = mongoose.model('Feedback', feedbackSchema);
