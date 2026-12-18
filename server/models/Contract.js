const mongoose = require('mongoose');

const contractSchema = new mongoose.Schema(
  {
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true, unique: true },
    employerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    workerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    scopeSummary: { type: String, required: true },
    budget: { type: Number, required: true },
    maxRevisions: { type: Number, default: 2 },
    ipTransfer: { type: Boolean, default: true },
    confidentiality: { type: Boolean, default: true },
    termsSnapshot: { type: String, default: '' },
    employerAcceptedAt: { type: Date, default: null },
    workerAcceptedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ['pending', 'active', 'completed', 'terminated'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Contract', contractSchema);
