const Attendance = require('../models/Attendance');
const { addDays, weekStart, monthRange } = require('../utils/dates');

/**
 * Pairs check-in/out events for one day. Unpaired punches are flagged rather than guessed at,
 * and an open session on the current day is counted live and marked `inProgress`.
 */
function summarizeDay(doc, todayKey, now = new Date()) {
  const events = [...doc.events].sort((a, b) => a.at - b.at);
  const flags = new Set();
  let open = null;
  let minutes = 0;

  events.forEach((ev) => {
    if (ev.type === 'in') {
      if (open) flags.add('Missing check-out');
      open = ev;
    } else if (!open) {
      flags.add('Missing check-in');
    } else {
      minutes += (ev.at - open.at) / 60000;
      open = null;
    }
  });

  let inProgress = false;
  if (open) {
    if (doc.date === todayKey) {
      inProgress = true;
      minutes += (now - open.at) / 60000;
    } else {
      flags.add('Missing check-out');
    }
  }

  return {
    date: doc.date,
    minutes: Math.round(minutes),
    inProgress,
    flags: [...flags],
    events: events.map((e) => ({ _id: e._id, type: e.type, at: e.at, photo: e.photo || null })),
  };
}

/** Daily durations plus weekly (Mon-Sun) and monthly totals from paired punches. */
async function monthReport(userId, month, todayKey) {
  const { first, last } = monthRange(month);
  const from = weekStart(first);
  const to = addDays(weekStart(last), 6);

  const docs = await Attendance.find({ user: userId, date: { $gte: from, $lte: to } }).sort({ date: 1 }).lean();
  const all = docs.map((d) => summarizeDay(d, todayKey));

  const weeks = {};
  all.forEach((d) => {
    const w = weekStart(d.date);
    weeks[w] = (weeks[w] || 0) + d.minutes;
  });

  const days = all.filter((d) => d.date >= first && d.date <= last);
  return {
    month,
    days,
    weeks: Object.entries(weeks)
      .map(([start, minutes]) => ({ weekStart: start, weekEnd: addDays(start, 6), minutes }))
      .sort((a, b) => a.weekStart.localeCompare(b.weekStart)),
    monthMinutes: days.reduce((sum, d) => sum + d.minutes, 0),
    missingPunchDays: days.filter((d) => d.flags.length).length,
  };
}

module.exports = { summarizeDay, monthReport };
