const mongoose = require('mongoose');

const { Schema } = mongoose;

// Replies attached to a ledger entry (kept separate so ledger entries stay immutable).
const pointResponseSchema = new Schema(
  {
    entry: { type: Schema.Types.ObjectId, ref: 'PointEntry', required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, required: true, trim: true, minlength: 1, maxlength: 500 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

module.exports = mongoose.model('PointResponse', pointResponseSchema);
