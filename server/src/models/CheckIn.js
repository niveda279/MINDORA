import mongoose from 'mongoose';

export const PRESSURES = ['academic', 'exams', 'personal', 'health', 'financial', 'other'];

const score = { type: Number, min: 1, max: 5, required: true };

const checkInSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    day: { type: String, required: true }, // YYYY-MM-DD in the institution's time zone
    mood: score, // 1 very low … 5 very good
    stress: score, // 1 calm … 5 very stressed
    sleep: score, // 1 poor … 5 restful
    motivation: score, // 1 none … 5 high
    energy: score, // 1 drained … 5 energised
    pressures: { type: [String], enum: PRESSURES, default: [] },
    // Private to the student. Never shared with staff, never sent to the AI.
    reflection: {
      type: new mongoose.Schema(
        { text: { type: String, maxlength: 2000 }, mode: { type: String, enum: ['text', 'voice'] } },
        { _id: false },
      ),
      select: false,
    },
  },
  { timestamps: true },
);

checkInSchema.index({ student: 1, day: 1 }, { unique: true });

export const CheckIn = mongoose.model('CheckIn', checkInSchema);
