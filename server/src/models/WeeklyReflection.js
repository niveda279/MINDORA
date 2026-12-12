import mongoose from 'mongoose';

const weeklyReflectionSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    weekStart: { type: String, required: true },
    text: String,
    source: { type: String, enum: ['ai', 'template'] },
    checkInCount: Number,
  },
  { timestamps: true },
);
weeklyReflectionSchema.index({ student: 1, weekStart: 1 }, { unique: true });

export const WeeklyReflection = mongoose.model('WeeklyReflection', weeklyReflectionSchema);
