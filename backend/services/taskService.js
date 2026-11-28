const Task = require('../models/Task');
const Notification = require('../models/Notification');
const { toKey, addDays, addMonths, nextWorkday } = require('../utils/dates');

const PRIORITY_RANK = { High: 0, Medium: 1, Low: 2 };

/** Open work a staff member is expected to look at on `today` (overdue, due today, or already underway). */
const openWorkQuery = (userId, today) => ({
  assignedTo: userId,
  status: { $ne: 'Done' },
  $or: [{ dueDate: { $lte: today } }, { status: { $in: ['In Progress', 'Blocked'] } }],
});

const nextDueDate = (task, today) => {
  const base = task.dueDate > today ? task.dueDate : today;
  if (task.recurrence === 'daily') return nextWorkday(base);
  if (task.recurrence === 'weekly') return addDays(base, 7);
  return addMonths(base, 1);
};

/**
 * Single place that moves a task between statuses so staff and manager paths behave identically:
 * keeps completion bookkeeping consistent and spawns the next occurrence of recurring tasks.
 */
async function applyStatus(task, status, blockedReason) {
  const today = toKey();
  task.status = status;
  task.blockedReason = status === 'Blocked' ? blockedReason : undefined;
  task.completedAt = status === 'Done' ? new Date() : undefined;
  task.completedDate = status === 'Done' ? today : undefined;

  const spawn = status === 'Done' && task.recurrence !== 'none' && !task.spawnedNext;
  if (spawn) task.spawnedNext = true;
  await task.save();

  if (spawn) {
    const due = nextDueDate(task, today);
    await Task.create({
      title: task.title,
      description: task.description,
      assignedTo: task.assignedTo,
      createdBy: task.createdBy,
      priority: task.priority,
      recurrence: task.recurrence,
      recurrenceSource: task._id,
      dueDate: due,
      originalDueDate: due,
    });
  }
  return task;
}

/** Adds `isOverdue` and any manager changes still waiting for the staff member's acknowledgement. */
async function decorate(tasks, today = toKey()) {
  if (!tasks.length) return [];
  const pending = await Notification.find({
    task: { $in: tasks.map((t) => t._id) },
    requiresAck: true,
    acknowledgedAt: null,
  })
    .sort({ createdAt: 1 })
    .select('task message createdAt')
    .lean();

  const byTask = new Map();
  pending.forEach((n) => {
    const key = String(n.task);
    byTask.set(key, [...(byTask.get(key) || []), { _id: n._id, message: n.message, createdAt: n.createdAt }]);
  });

  return tasks.map((t) => ({
    ...t,
    isOverdue: t.status !== 'Done' && t.dueDate < today,
    pendingChanges: byTask.get(String(t._id)) || [],
    pendingAck: byTask.has(String(t._id)),
  }));
}

const sortByUrgency = (a, b) =>
  a.dueDate.localeCompare(b.dueDate) || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];

module.exports = { openWorkQuery, applyStatus, decorate, sortByUrgency };
