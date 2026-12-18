const mongoose = require('mongoose');

const assessmentResultSchema = new mongoose.Schema(
  {
    workerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assessmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Assessment',
      required: true,
    },
    score: {
      type: Number,
      required: true,
    },
    totalPoints: {
      type: Number,
      required: true,
    },
    percentage: {
      type: Number,
      required: true,
    },
    passed: {
      type: Boolean,
      required: true,
    },
    answers: [
      {
        questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'AssessmentQuestion' },
        selectedOption: { type: Number },
        isCorrect: { type: Boolean },
      },
    ],
    completedAt: {
      type: Date,
      default: Date.now,
    },
    timeTaken: {
      type: Number, // in seconds
      default: 0,
    },
    // Anti-Cheating & AI Proctoring
    tabSwitchCount: {
      type: Number,
      default: 0,
    },
    isProctored: {
      type: Boolean,
      default: true,
    },
    cheatingFlag: {
      type: Boolean,
      default: false,
    },
    proctorNotes: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

// A worker can take the same assessment multiple times
assessmentResultSchema.index({ workerId: 1, assessmentId: 1 });

module.exports = mongoose.model('AssessmentResult', assessmentResultSchema);
