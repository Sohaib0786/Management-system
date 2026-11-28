const PointEntry = require('../models/PointEntry');
const PointResponse = require('../models/PointResponse');
const Task = require('../models/Task');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { toKey } = require('../utils/dates');
const { notify } = require('../services/notificationService');
const { summarizeDay } = require('../services/hoursService');

const withResponses = async (entries) => {
  const responses = await PointResponse.find({ entry: { $in: entries.map((e) => e._id) } })
    .populate('user', 'name role')
    .sort({ createdAt: 1 })
    .lean();
  const map = new Map();
  responses.forEach((r) => map.set(String(r.entry), [...(map.get(String(r.entry)) || []), r]));
  return entries.map((e) => ({ ...e, responses: map.get(String(e._id)) || [] }));
};

const populateEntries = (query) =>
  query
    .populate('createdBy', 'name')
    .populate('task', 'title')
    .populate('correctionOf', 'points reason date')
    .sort({ createdAt: -1 })
    .lean();

exports.create = asyncHandler(async (req, res) => {
  const { staffId, points, reason, date, taskId, correctionOf } = req.body;
  const staff = await User.findOne({ _id: staffId, role: 'staff' });
  if (!staff) throw new ApiError(404, 'Staff member not found');

  if (taskId && !(await Task.exists({ _id: taskId, assignedTo: staffId }))) throw new ApiError(400, 'That task does not belong to this staff member');
  if (correctionOf && !(await PointEntry.exists({ _id: correctionOf, staff: staffId }))) {
    throw new ApiError(400, 'The entry being corrected was not found for this staff member');
  }

  const entry = await PointEntry.create({
    staff: staffId, createdBy: req.user._id, points, reason, date: date || toKey(), task: taskId, correctionOf,
  });
  await notify(staff._id, {
    type: 'points',
    message: `${req.user.name} recorded ${points > 0 ? '+' : ''}${points} point${Math.abs(points) === 1 ? '' : 's'}${correctionOf ? ' (correction)' : ''}: ${reason}`,
  });
  res.status(201).json({ entry });
});

exports.list = asyncHandler(async (req, res) => {
  const staffId = req.user.role === 'staff' ? req.user._id : req.query.staffId;
  if (!staffId) throw new ApiError(400, 'Choose a staff member');
  const entries = await withResponses(await populateEntries(PointEntry.find({ staff: staffId })));
  const total = entries.reduce((s, e) => s + e.points, 0);
  const positive = entries.filter((e) => e.points > 0).reduce((s, e) => s + e.points, 0);
  res.json({ entries, totals: { total, positive, negative: total - positive } });
});

exports.respond = asyncHandler(async (req, res) => {
  const entry = await PointEntry.findById(req.params.id).lean();
  if (!entry || (req.user.role === 'staff' && String(entry.staff) !== String(req.user._id))) throw new ApiError(404, 'Entry not found');

  const response = await PointResponse.create({ entry: entry._id, user: req.user._id, message: req.body.message });
  const recipient = req.user.role === 'staff' ? entry.createdBy : entry.staff;
  await notify(recipient, { type: 'points_response', message: `${req.user.name} replied on a points entry: ${req.body.message}` });
  res.status(201).json({ response });
});

// Everything a manager needs to review one staff member's day in one call.
exports.review = asyncHandler(async (req, res) => {
  const { staffId } = req.query;
  const date = req.query.date || toKey();
  const staff = await User.findOne({ _id: staffId, role: 'staff' }).select('name email isActive');
  if (!staff) throw new ApiError(404, 'Staff member not found');

  const [completed, attendance, entries] = await Promise.all([
    Task.find({ assignedTo: staffId, status: 'Done', completedDate: date }).sort({ completedAt: 1 }).lean(),
    Attendance.findOne({ user: staffId, date }).populate('carried.task', 'title dueDate').lean(),
    withResponses(await populateEntries(PointEntry.find({ staff: staffId, date }))),
  ]);

  res.json({
    date,
    staff,
    completed: completed.map((t) => ({ ...t, completedLate: t.completedDate > t.dueDate })),
    attendance: attendance ? { ...summarizeDay(attendance, toKey()), carried: attendance.carried } : null,
    entries,
  });
});
