const Task = require('../models/Task');
const User = require('../models/User');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { toKey } = require('../utils/dates');
const { notify } = require('../services/notificationService');
const { applyStatus, decorate, sortByUrgency } = require('../services/taskService');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TRACKED = ['title', 'description', 'dueDate', 'priority', 'recurrence'];
const LABELS = { title: 'title', description: 'description', dueDate: 'due date', priority: 'priority', recurrence: 'repeat', status: 'status' };

const requireActiveStaff = async (id) => {
  const staff = await User.findOne({ _id: id, role: 'staff', isActive: true });
  if (!staff) throw new ApiError(400, 'Assign the task to an active staff member');
  return staff;
};

// Staff only ever see their own tasks; a foreign id is reported as "not found", never "forbidden".
const scopedFilter = (req, id) => ({ _id: id, ...(req.user.role === 'staff' ? { assignedTo: req.user._id } : {}) });

const describe = (changes) =>
  changes.map((c) => (c.field === 'description' ? 'description updated' : `${LABELS[c.field]} ${c.from || 'none'} to ${c.to || 'none'}`)).join(', ');

exports.list = asyncHandler(async (req, res) => {
  const q = req.query;
  const today = toKey();
  const filter = {};

  if (req.user.role === 'staff') filter.assignedTo = req.user._id;
  else if (q.assignedTo) filter.assignedTo = q.assignedTo;
  if (q.priority) filter.priority = q.priority;
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ title: rx }, { description: rx }];
  }
  const and = [];
  if (q.status) and.push({ status: q.status });
  if (q.overdue === 'true') and.push({ status: { $ne: 'Done' }, dueDate: { $lt: today } });
  if (and.length) filter.$and = and;

  const [items, total] = await Promise.all([
    Task.find(filter)
      .populate('assignedTo', 'name email isActive')
      .sort({ dueDate: q.sort === 'desc' ? -1 : 1, _id: 1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .lean(),
    Task.countDocuments(filter),
  ]);

  res.json({ items: await decorate(items, today), total, page: q.page, pages: Math.max(1, Math.ceil(total / q.limit)) });
});

// The staff member's day: overdue / carried-forward work first, then today, then what is underway.
exports.myPlan = asyncHandler(async (req, res) => {
  const today = toKey();
  const [open, done] = await Promise.all([
    Task.find({ assignedTo: req.user._id, status: { $ne: 'Done' } }).lean(),
    Task.find({ assignedTo: req.user._id, status: 'Done', completedDate: today }).lean(),
  ]);
  const decorated = await decorate([...open, ...done], today);
  const byId = new Map(decorated.map((t) => [String(t._id), t]));
  const pick = (list) => list.map((t) => byId.get(String(t._id))).sort(sortByUrgency);
  const underway = (t) => ['In Progress', 'Blocked'].includes(t.status);

  res.json({
    date: today,
    overdue: pick(open.filter((t) => t.dueDate < today)),
    dueToday: pick(open.filter((t) => t.dueDate === today)),
    ongoing: pick(open.filter((t) => t.dueDate > today && underway(t))),
    upcoming: pick(open.filter((t) => t.dueDate > today && !underway(t))).slice(0, 15),
    doneToday: pick(done),
  });
});

exports.get = asyncHandler(async (req, res) => {
  const task = await Task.findOne(scopedFilter(req, req.params.id)).populate('assignedTo', 'name email').lean();
  if (!task) throw new ApiError(404, 'Task not found');
  const [decorated] = await decorate([task]);
  res.json({ task: decorated });
});

exports.create = asyncHandler(async (req, res) => {
  const staff = await requireActiveStaff(req.body.assignedTo);
  const task = await Task.create({ ...req.body, originalDueDate: req.body.dueDate, createdBy: req.user._id });
  await notify(staff._id, {
    type: 'task_assigned',
    task: task._id,
    message: `${req.user.name} assigned you "${task.title}" (due ${task.dueDate}, ${task.priority} priority)`,
  });
  res.status(201).json({ task });
});

exports.update = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');
  const body = req.body;
  const previousAssignee = String(task.assignedTo);

  const reassigned = body.assignedTo && String(body.assignedTo) !== previousAssignee;
  if (reassigned) {
    await requireActiveStaff(body.assignedTo);
    task.assignedTo = body.assignedTo;
  }

  const changes = [];
  TRACKED.forEach((field) => {
    if (body[field] !== undefined && String(body[field]) !== String(task[field])) {
      changes.push({ field, from: task[field], to: body[field] });
      task[field] = body[field];
    }
  });

  const statusChanged = body.status !== undefined && body.status !== task.status;
  if (statusChanged) {
    changes.push({ field: 'status', from: task.status, to: body.status });
    await applyStatus(task, body.status, body.blockedReason); // saves
  } else {
    await task.save();
  }

  // Staff get an in-app update that must be acknowledged, so changes made mid-task are never missed.
  if (reassigned) {
    await notify(previousAssignee, { type: 'task_reassigned', task: task._id, message: `"${task.title}" was reassigned to a teammate` });
    await notify(task.assignedTo, {
      type: 'task_assigned',
      task: task._id,
      requiresAck: true,
      message: `${req.user.name} assigned you "${task.title}" (due ${task.dueDate}, ${task.priority} priority)`,
    });
  } else if (changes.length) {
    await notify(task.assignedTo, {
      type: 'task_changed',
      task: task._id,
      requiresAck: true,
      message: `${req.user.name} updated "${task.title}": ${describe(changes)}`,
    });
  }

  res.json({ task });
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, assignedTo: req.user._id });
  if (!task) throw new ApiError(404, 'Task not found');
  if (task.status === req.body.status && req.body.status !== 'Blocked') return res.json({ task });

  const from = task.status;
  await applyStatus(task, req.body.status, req.body.blockedReason);
  await notify(task.createdBy, {
    type: 'task_status',
    task: task._id,
    message: `${req.user.name} moved "${task.title}" from ${from} to ${task.status}${task.status === 'Blocked' ? `: ${task.blockedReason}` : ''}`,
  });
  return res.json({ task });
});

exports.remove = asyncHandler(async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');
  await Notification.deleteMany({ task: task._id });
  res.json({ message: 'Task deleted' });
});
