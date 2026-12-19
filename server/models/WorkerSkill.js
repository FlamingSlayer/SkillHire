const mongoose = require('mongoose');

const workerSkillSchema = new mongoose.Schema(
  {
    workerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    skillId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Skill',
      required: true,
    },
    proficiencyLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'expert'],
      default: 'beginner',
    },
    verificationStatus: {
      type: String,
      enum: ['unverified', 'assessment-verified', 'practical-verified', 'work-verified'],
      default: 'unverified',
    },
    assessmentScore: {
      type: Number,
      default: 0,
    },
    selfDeclared: {
      type: Boolean,
      default: true,
    },
    cycleNumber: {
      type: Number,
      default: 1,
    },
    cycleStartAt: {
      type: Date,
      default: Date.now,
    },
    cycleDueAt: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
    nextCycleAt: {
      type: Date,
      default: null,
    },
    lastVerifiedAt: {
      type: Date,
      default: null,
    },
    verificationStreak: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// Ensure a worker can only have each skill once
workerSkillSchema.index({ workerId: 1, skillId: 1 }, { unique: true });

module.exports = mongoose.model('WorkerSkill', workerSkillSchema);
