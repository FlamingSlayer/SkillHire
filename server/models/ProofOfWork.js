const mongoose = require('mongoose');

const proofOfWorkSchema = new mongoose.Schema(
  {
    workerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Project title is required'],
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    skillsUsed: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Skill',
      },
    ],
    githubLink: { type: String, default: '' },
    demoLink: { type: String, default: '' },
    screenshots: [{ type: String }],
    completionDate: { type: Date },
    // Link to platform job if applicable
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
    },
    feedbackId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Feedback',
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    clientRating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    clientFeedback: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ProofOfWork', proofOfWorkSchema);
