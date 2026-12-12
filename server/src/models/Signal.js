import mongoose from 'mongoose';

const indicatorSchema = new mongoose.Schema(
  {
    metric: String,
    label: String,
    baselineMean: Number,
    recentMean: Number,
    change: Number, // in the adverse direction, scale points
    adverseDays: Number,
    recentCount: Number,
    flagged: Boolean,
  },
  { _id: false },
);

const signalSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: {
      type: String,
      enum: ['active', 'confirmed', 'dismissed', 'cleared'],
      default: 'active',
    },
    level: { type: String, enum: ['attention', 'elevated'], required: true },
    needs: [String],
    indicators: [indicatorSchema],
    reasons: [String],
    sustainedDistress: Boolean,
    recommendedAction: { type: { type: String }, text: String },
    comparison: {
      baselineStart: String,
      baselineEnd: String,
      baselineCount: Number,
      recentStart: String,
      recentEnd: String,
      recentCount: Number,
    },
    dataNote: String,
    lastEvaluatedAt: Date,
    review: {
      by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      byRole: String,
      at: Date,
      decision: { type: String, enum: ['confirmed', 'dismissed'] },
      note: String,
    },
    clearedAt: Date,
  },
  { timestamps: true },
);

export const Signal = mongoose.model('Signal', signalSchema);
