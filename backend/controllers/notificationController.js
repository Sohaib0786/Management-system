const Notification = require('../models/Notification');
const Task = require('../models/Task');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { notify } = require('../services/notificationService');

exports.list = asyncHandler(async (req, res) => {
  const [items, unread, pendingAck] = await Promise.all([
    Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(60).populate('task', 'title').lean(),
    Notification.countDocuments({ user: req.user._id, readAt: null }),
    Notification.countDocuments({ user: req.user._id, requiresAck: true, acknowledgedAt: null }),
  ]);
  res.json({ items, unread, pendingAck });
});

exports.markRead = asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { readAt: new Date() }, { new: true });
  if (!n) throw new ApiError(404, 'Notification not found');
  res.json({ notification: n });
});

exports.markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, readAt: null }, { readAt: new Date() });
  res.json({ message: 'All notifications marked as read' });
});

// Acknowledging tells the manager the change was seen.
exports.acknowledge = asyncHandler(async (req, res) => {
  const n = await Notification.findOne({ _id: req.params.id, user: req.user._id, requiresAck: true });
  if (!n) throw new ApiError(404, 'Notification not found');
  if (!n.acknowledgedAt) {
    n.acknowledgedAt = new Date();
    n.readAt = n.readAt || n.acknowledgedAt;
    await n.save();
    const task = n.task ? await Task.findById(n.task).select('title createdBy') : null;
    if (task) {
      await notify(task.createdBy, { type: 'task_ack', task: task._id, message: `${req.user.name} acknowledged the update to "${task.title}"` });
    }
  }
  res.json({ notification: n });
});
