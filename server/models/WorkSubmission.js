const mongoose = require('mongoose');

const workSubmissionSchema = new mongoose.Schema(
  {
    assignmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobAssignment',
      required: true,
    },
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
    description: {
      type: String,
      required: [true, 'Submission description is required'],
    },
    deliverables: [
      {
        type: { type: String, enum: ['link', 'file', 'github', 'deployment', 'video'] },
        url: { type: String, required: true },
        label: { type: String, default: '' },
      },
    ],
    // Automated GitHub PR & Code Quality Inspection Report
    codeQualityReport: {
      grade: { type: String, enum: ['A+', 'A', 'B', 'C', 'N/A'], default: 'N/A' },
      score: { type: Number, default: 0 },
      summary: { type: String, default: '' },
      checks: [
        {
          name: { type: String },
          passed: { type: Boolean },
          details: { type: String },
        },
      ],
      analyzedAt: { type: Date },
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'revision-requested', 'rejected'],
      default: 'pending',
    },
    revisionNotes: {
      type: String,
      default: '',
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('WorkSubmission', workSubmissionSchema);
