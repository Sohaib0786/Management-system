/**
 * Calendar helpers. Workdays are plain "YYYY-MM-DD" strings evaluated in APP_TIMEZONE,
 * which keeps due dates and attendance days stable regardless of the server's timezone.
 */
const { timezone } = require('../config/env');

const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: timezone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const toKey = (date = new Date()) => formatter.format(date);

const parse = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const fromDate = (dt) => dt.toISOString().slice(0, 10);

const addDays = (key, n) => {
  const dt = parse(key);
  dt.setUTCDate(dt.getUTCDate() + n);
  return fromDate(dt);
};

const addMonths = (key, n) => {
  const [y, m, d] = key.split('-').map(Number);
  const target = new Date(Date.UTC(y, m - 1 + n, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return fromDate(target);
};

const isWeekend = (key) => [0, 6].includes(parse(key).getUTCDay());

const nextWorkday = (key) => {
  let next = addDays(key, 1);
  while (isWeekend(next)) next = addDays(next, 1);
  return next;
};

// Weeks start on Monday.
const weekStart = (key) => addDays(key, -((parse(key).getUTCDay() + 6) % 7));

const monthRange = (month) => {
  const first = `${month}-01`;
  return { first, last: addDays(addMonths(first, 1), -1) };
};

module.exports = { toKey, addDays, addMonths, nextWorkday, weekStart, monthRange };
