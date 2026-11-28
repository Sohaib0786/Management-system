const Notification = require('../models/Notification');
const asyncHandler = require('../utils/asyncHandler');
const { toKey } = require('../utils/dates');
const { getOverview } = require('../services/staffService');

exports.manager = asyncHandler(async (req, res) => {
  const today = toKey();
  const [staff, awaitingAck] = await Promise.all([
    getOverview(today),
    Notification.countDocuments({ requiresAck: true, acknowledgedAt: null }),
  ]);
  const active = staff.filter((s) => s.isActive);
  const sum = (key) => active.reduce((total, s) => total + s.stats[key], 0);

  res.json({
    date: today,
    kpis: {
      activeStaff: active.length,
      checkedIn: active.filter((s) => s.today.state === 'in').length,
      openTasks: sum('open'),
      overdue: sum('overdue'),
      blocked: sum('blocked'),
      doneToday: sum('doneToday'),
      awaitingAck,
    },
    staff: active,
  });
});
