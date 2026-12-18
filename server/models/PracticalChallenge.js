const mongoose = require('mongoose');

const practicalChallengeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Challenge title is required'],
      trim: true,
    },
    skillId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Skill',
      required: true,
    },
    category: {
      type: String,
      default: 'Development',
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
    },
    instructions: {
      type: String,
      required: [true, 'Instructions are required'],
    },
    starterCode: {
      type: String,
      required: true,
    },
    functionName: {
      type: String,
      required: true,
      default: 'solution',
    },
    testCases: [
      {
        input: { type: String, required: true }, // JSON-encoded arguments e.g. "[1, 2, 3]"
        expectedOutput: { type: String, required: true }, // JSON-encoded expected return value
        description: { type: String, default: '' },
        isHidden: { type: Boolean, default: false },
      },
    ],
    timeLimitSeconds: {
      type: Number,
      default: 300,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PracticalChallenge', practicalChallengeSchema);
