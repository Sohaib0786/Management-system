const fs = require('fs');
const path = require('path');
const Attendance = require('../models/Attendance');
const Task = require('../models/Task');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { discardUpload } = require('../middleware/upload');
const { uploadDir } = require('../config/env');
const { toKey } = require('../utils/dates');
const { openWorkQuery } = require('../services/taskService');
const { summarizeDay, monthReport } = require('../services/hoursService');
const { checkOutNotes } = require('../validators/schemas');

const lastEvent = (doc) => (doc && doc.events.length ? doc.events[doc.events.length - 1] : null);

exports.today = asyncHandler(async (req, res) => {
  const date = toKey();
  const doc = await Attendance.findOne({ user: req.user._id, date }).lean();
  const day = doc ? summarizeDay(doc, date) : { date, minutes: 0, inProgress: false, flags: [], events: [] };
  const last = day.events[day.events.length - 1];
  res.json({ ...day, state: last && last.type === 'in' ? 'in' : 'out' });
});

exports.checkIn = asyncHandler(async (req, res) => {
  try {
    if (!req.file) throw new ApiError(400, 'Take a photo to check in');
    const date = toKey();
    const doc = (await Attendance.findOne({ user: req.user._id, date })) || new Attendance({ user: req.user._id, date, events: [] });
    if (lastEvent(doc)?.type === 'in') throw new ApiError(409, 'You are already checked in');

    doc.events.push({ type: 'in', at: new Date(), photo: req.file.filename });
    await doc.save();
    res.status(201).json({ attendance: summarizeDay(doc.toObject(), date) });
  } catch (err) {
    discardUpload(req);
    throw err;
  }
});

/**
 * Closes the day. The check-out time is always recorded, even with work remaining. Every open
 * task for today stays open and is flagged as carried forward, with an optional reason/next step.
 */
exports.checkOut = asyncHandler(async (req, res) => {
  try {
    let rawNotes = [];
    if (req.body.notes) {
      try {
        rawNotes = JSON.parse(req.body.notes);
      } catch (e) {
        throw new ApiError(400, 'Carry-forward notes were not valid');
      }
    }
    const notes = checkOutNotes.parse(rawNotes);

    const date = toKey();
    const doc = await Attendance.findOne({ user: req.user._id, date });
    if (!doc || lastEvent(doc)?.type !== 'in') throw new ApiError(409, 'You are not checked in today');

    doc.events.push({ type: 'out', at: new Date(), photo: req.file ? req.file.filename : undefined });

    const openTasks = await Task.find(openWorkQuery(req.user._id, date));
    const noteMap = new Map(notes.map((n) => [n.taskId, n]));
    doc.carried = openTasks.map((t) => {
      const n = noteMap.get(String(t._id));
      return { task: t._id, reason: n?.reason || '', nextStep: n?.nextStep || '' };
    });
    await doc.save(); // the punch is stored before any task bookkeeping

    await Promise.all(
      openTasks.map((t) => {
        const n = noteMap.get(String(t._id));
        if (n && (n.reason || n.nextStep)) t.carryNotes.push({ date, reason: n.reason, nextStep: n.nextStep });
        if (t.lastCarriedDate !== date) {
          t.carryForwardCount += 1;
          t.lastCarriedDate = date;
        }
        return t.save();
      })
    );

    res.json({ attendance: summarizeDay(doc.toObject(), date), carriedForward: openTasks.length });
  } catch (err) {
    discardUpload(req);
    throw err;
  }
});

exports.hours = asyncHandler(async (req, res) => {
  const today = toKey();
  let userId = req.user._id;
  if (req.user.role === 'manager' && req.query.userId) {
    const staff = await User.findOne({ _id: req.query.userId, role: 'staff' }).select('name');
    if (!staff) throw new ApiError(404, 'Staff member not found');
    userId = staff._id;
  }
  res.json(await monthReport(userId, req.query.month || today.slice(0, 7), today));
});

// Photos are private: only the person in the photo and the manager can view them.
exports.photo = asyncHandler(async (req, res) => {
  const file = path.basename(req.params.filename);
  const doc = await Attendance.findOne({ 'events.photo': file }).select('user').lean();
  if (!doc) throw new ApiError(404, 'Photo not found');
  if (req.user.role !== 'manager' && String(doc.user) !== String(req.user._id)) throw new ApiError(404, 'Photo not found');

  const full = path.join(uploadDir, file);
  if (!fs.existsSync(full)) throw new ApiError(404, 'Photo not found');
  res.set('Cache-Control', 'private, max-age=3600');
  res.sendFile(full);
});
