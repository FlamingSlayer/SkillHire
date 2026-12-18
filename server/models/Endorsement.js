const mongoose = require('mongoose');

const endorsementSchema = new mongoose.Schema(
  {
    workerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    endorserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    skillId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Skill',
      required: true,
    },
    comment: {
      type: String,
      maxlength: [500, 'Comment cannot exceed 500 characters'],
      default: '',
    },
  },
  { timestamps: true }
);

// One endorsement per skill per endorser per worker
endorsementSchema.index({ workerId: 1, endorserId: 1, skillId: 1 }, { unique: true });
endorsementSchema.index({ workerId: 1, skillId: 1 });

module.exports = mongoose.model('Endorsement', endorsementSchema);
