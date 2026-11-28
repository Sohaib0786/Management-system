const mongoose = require('mongoose');

const { Schema } = mongoose;

const eventSchema = new Schema({
  type: { type: String, enum: ['in', 'out'], required: true },
  at: { type: Date, required: true }, // server time: the authoritative timestamp
  photo: { type: String }, // stored file name (served only through the authenticated photo route)
});

const carriedSchema = new Schema(
  {
    task: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
    reason: { type: String, default: '' },
    nextStep: { type: String, default: '' },
  },
  { _id: false }
);

// One document per staff member per workday; events are paired in/out punches.
const attendanceSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true },
    events: [eventSchema],
    carried: [carriedSchema], // unfinished work recorded when closing the day
  },
  { timestamps: true }
);

attendanceSchema.index({ user: 1, date: 1 }, { unique: true });
attendanceSchema.index({ 'events.photo': 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
