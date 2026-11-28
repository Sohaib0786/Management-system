const mongoose = require('mongoose');

const { Schema } = mongoose;

const carryNoteSchema = new Schema(
  {
    date: { type: String, required: true }, // workday the note was written
    reason: { type: String, trim: true, maxlength: 300, default: '' },
    nextStep: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { _id: false, timestamps: { createdAt: true, updatedAt: false } }
);

const taskSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    status: { type: String, enum: ['Todo', 'In Progress', 'Blocked', 'Done'], default: 'Todo' },
    blockedReason: { type: String, trim: true, maxlength: 300 },
    dueDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    originalDueDate: { type: String, required: true }, // never changes after creation
    recurrence: { type: String, enum: ['none', 'daily', 'weekly', 'monthly'], default: 'none' },
    recurrenceSource: { type: Schema.Types.ObjectId, ref: 'Task' },
    spawnedNext: { type: Boolean, default: false },
    completedAt: Date,
    completedDate: String,
    carryForwardCount: { type: Number, default: 0 },
    lastCarriedDate: String,
    carryNotes: [carryNoteSchema],
  },
  { timestamps: true }
);

taskSchema.index({ assignedTo: 1, status: 1, dueDate: 1 });
taskSchema.index({ assignedTo: 1, completedDate: 1 });

module.exports = mongoose.model('Task', taskSchema);
