const mongoose = require('mongoose');

const portfolioSchema = new mongoose.Schema(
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
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },
    problem: { type: String, maxlength: 1000, default: '' },
    solution: { type: String, maxlength: 1000, default: '' },
    outcome: { type: String, maxlength: 1000, default: '' },
    category: {
      type: String,
      enum: ['web-app', 'mobile-app', 'api', 'ui-ux', 'data-science', 'devops', 'other'],
      default: 'web-app',
    },
    technologies: [{ type: String, trim: true }],
    githubUrl: { type: String, default: '' },
    liveUrl: { type: String, default: '' },
    screenshots: [{ type: String }],
    completionDate: { type: Date },
    highlights: [{ type: String }],
    isPublic: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

portfolioSchema.index({ workerId: 1, createdAt: -1 });

module.exports = mongoose.model('Portfolio', portfolioSchema);
