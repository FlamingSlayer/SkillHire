const mongoose = require('mongoose');

const assessmentAttemptSchema = new mongoose.Schema(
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
    cycleNumber: {
      type: Number,
      default: 1,
    },
    attemptNumber: {
      type: Number,
      default: 1,
    },
    assignedQuestionIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AssessmentQuestion',
      },
    ],
    optionOrders: [
      {
        questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
        order: [{ type: Number }],
      },
    ],
    status: {
      type: String,
      enum: ['in_progress', 'submitted'],
      default: 'in_progress',
    },
    passed: {
      type: Boolean,
      default: false,
    },
    submittedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

assessmentAttemptSchema.index(
  { workerId: 1, assessmentId: 1, cycleNumber: 1, attemptNumber: 1 },
  { unique: true }
);

module.exports = mongoose.model('AssessmentAttempt', assessmentAttemptSchema);
