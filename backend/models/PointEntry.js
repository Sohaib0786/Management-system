const mongoose = require('mongoose');

const { Schema } = mongoose;

/**
 * Append-only points ledger. Entries can never be edited or deleted; a mistake is fixed by
 * adding a new entry that references the original through `correctionOf` with an explanation.
 */
const pointEntrySchema = new Schema(
  {
    staff: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    points: {
      type: Number,
      required: true,
      validate: [{ validator: (n) => Number.isInteger(n) && n !== 0, message: 'Points must be a non-zero integer' }],
    },
    reason: { type: String, required: true, trim: true, minlength: 3, maxlength: 500 },
    date: { type: String, required: true }, // workday being reviewed
    task: { type: Schema.Types.ObjectId, ref: 'Task' },
    correctionOf: { type: Schema.Types.ObjectId, ref: 'PointEntry' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const blocked = function blocked() {
  throw new Error('The points ledger is append-only: add a correcting entry instead.');
};

pointEntrySchema.pre('save', function guard(next) {
  if (!this.isNew) return blocked();
  return next();
});
[
  'updateOne', 'updateMany', 'findOneAndUpdate', 'findOneAndReplace', 'replaceOne',
  'deleteOne', 'deleteMany', 'findOneAndDelete',
].forEach((op) => pointEntrySchema.pre(op, blocked));

module.exports = mongoose.model('PointEntry', pointEntrySchema);
