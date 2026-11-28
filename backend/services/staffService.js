const User = require('../models/User');
const Task = require('../models/Task');
const Attendance = require('../models/Attendance');
const PointEntry = require('../models/PointEntry');
const { summarizeDay } = require('./hoursService');

/** Staff list enriched with today's attendance, workload and points for the manager's views. */
async function getOverview(today) {
  const staff = await User.find({ role: 'staff' }).sort({ isActive: -1, name: 1 }).lean();
  const ids = staff.map((s) => s._id);
  const open = { $ne: ['$status', 'Done'] };

  const [taskStats, pointStats, attendance] = await Promise.all([
    Task.aggregate([
      { $match: { assignedTo: { $in: ids } } },
      {
        $group: {
          _id: '$assignedTo',
          open: { $sum: { $cond: [open, 1, 0] } },
          overdue: { $sum: { $cond: [{ $and: [open, { $lt: ['$dueDate', today] }] }, 1, 0] } },
          blocked: { $sum: { $cond: [{ $eq: ['$status', 'Blocked'] }, 1, 0] } },
          doneToday: { $sum: { $cond: [{ $eq: ['$completedDate', today] }, 1, 0] } },
        },
      },
    ]),
    PointEntry.aggregate([{ $match: { staff: { $in: ids } } }, { $group: { _id: '$staff', total: { $sum: '$points' } } }]),
    Attendance.find({ user: { $in: ids }, date: today }).lean(),
  ]);

  const taskMap = new Map(taskStats.map((t) => [String(t._id), t]));
  const pointMap = new Map(pointStats.map((p) => [String(p._id), p.total]));
  const attMap = new Map(attendance.map((a) => [String(a.user), a]));

  return staff.map((s) => {
    const stats = taskMap.get(String(s._id)) || {};
    const att = attMap.get(String(s._id));
    const day = att ? summarizeDay(att, today) : null;
    const last = day && day.events[day.events.length - 1];
    return {
      ...s,
      stats: { open: stats.open || 0, overdue: stats.overdue || 0, blocked: stats.blocked || 0, doneToday: stats.doneToday || 0 },
      points: pointMap.get(String(s._id)) || 0,
      today: {
        state: !day ? 'absent' : last && last.type === 'in' ? 'in' : 'out',
        firstIn: day ? (day.events.find((e) => e.type === 'in') || {}).at || null : null,
        minutes: day ? day.minutes : 0,
        flags: day ? day.flags : [],
      },
    };
  });
}

module.exports = { getOverview };
