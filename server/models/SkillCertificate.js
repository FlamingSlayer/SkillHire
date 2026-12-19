const mongoose = require('mongoose');

const skillCertificateSchema = new mongoose.Schema(
  {
    certificateId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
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
    sourceType: {
      type: String,
      enum: ['assessment', 'practical'],
      default: 'assessment',
    },
    skillId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Skill',
      required: true,
    },
    resultId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AssessmentResult',
      default: null,
    },
    skillName: {
      type: String,
      required: true,
    },
    assessmentTitle: {
      type: String,
      required: true,
    },
    scorePercentage: {
      type: Number,
      required: true,
    },
    passingScore: {
      type: Number,
      required: true,
    },
    cycleNumber: {
      type: Number,
      default: 1,
    },
    difficultyBreakdown: {
      easy: { correct: { type: Number, default: 0 }, total: { type: Number, default: 0 } },
      medium: { correct: { type: Number, default: 0 }, total: { type: Number, default: 0 } },
      hard: { correct: { type: Number, default: 0 }, total: { type: Number, default: 0 } },
    },
    issuedAt: {
      type: Date,
      default: Date.now,
    },
    validUntil: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true }
);

skillCertificateSchema.index({ workerId: 1, skillId: 1, cycleNumber: 1 });

module.exports = mongoose.model('SkillCertificate', skillCertificateSchema);
