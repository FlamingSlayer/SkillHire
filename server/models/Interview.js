const mongoose = require('mongoose');

const interviewSchema = new mongoose.Schema(
  {
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', default: null },
    employerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    workerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    scheduledFor: { type: Date, required: true },
    durationMinutes: { type: Number, default: 30, min: 15, max: 120 },
    timezone: { type: String, default: 'Asia/Kolkata' },
    meetingLink: { type: String, default: '' },
    notes: { type: String, maxlength: 500, default: '' },
    status: {
      type: String,
      enum: ['proposed', 'confirmed', 'completed', 'cancelled'],
      default: 'proposed',
    },
  },
  { timestamps: true }
);

interviewSchema.index({ employerId: 1, scheduledFor: 1 });
interviewSchema.index({ workerId: 1, scheduledFor: 1 });

module.exports = mongoose.model('Interview', interviewSchema);
