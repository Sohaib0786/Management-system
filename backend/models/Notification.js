const mongoose = require('mongoose');

const { Schema } = mongoose;

const notificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['task_assigned', 'task_changed', 'task_reassigned', 'task_status', 'task_ack', 'points', 'points_response'],
      required: true,
    },
    message: { type: String, required: true, maxlength: 500 },
    task: { type: Schema.Types.ObjectId, ref: 'Task' },
    requiresAck: { type: Boolean, default: false },
    acknowledgedAt: { type: Date, default: null },
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ task: 1, requiresAck: 1, acknowledgedAt: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
