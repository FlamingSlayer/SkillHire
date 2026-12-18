const mongoose = require('mongoose');

const jobAssignmentSchema = new mongoose.Schema(
  {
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
    status: {
      type: String,
      enum: ['assigned', 'in-progress', 'submitted', 'approved', 'completed', 'disputed'],
      default: 'assigned',
    },
    assignedAt: {
      type: Date,
      default: Date.now,
    },
    dueDate: {
      type: Date,
    },
    completedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

jobAssignmentSchema.index({ jobId: 1, workerId: 1 }, { unique: true });

module.exports = mongoose.model('JobAssignment', jobAssignmentSchema);
