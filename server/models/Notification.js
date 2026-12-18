const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: [
        'job-match',
        'application-received',
        'application-accepted',
        'application-rejected',
        'job-invitation',
        'assessment-assigned',
        'assessment-completed',
        'work-submitted',
        'work-approved',
        'work-revision',
        'feedback-received',
        'profile-update',
        'system',
        'chat-message',
        'endorsement-received',
        'dispute-raised',
        'dispute-resolved',
        'escrow-held',
        'payment-released',
        'escrow-refunded',
        'flash-task-claimed',
        'feedback-revealed',
        'feedback-pending',
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    data: {
      // Linked entity reference
      entityType: { type: String }, // 'job', 'application', 'feedback', etc.
      entityId: { type: mongoose.Schema.Types.ObjectId },
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, isRead: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
