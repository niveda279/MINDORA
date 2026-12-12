import mongoose from 'mongoose';

export const NEEDS = ['academic', 'motivation', 'sleep', 'stress', 'distress'];

const recommendationSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    signal: { type: mongoose.Schema.Types.ObjectId, ref: 'Signal' },
    need: { type: String, enum: NEEDS, required: true },
    title: String,
    description: String,
    steps: [String],
    pathway: { type: String, enum: ['self-help', 'mentor', 'counsellor'], required: true },
    source: { type: String, enum: ['ai', 'template'], default: 'template' },
    status: { type: String, enum: ['suggested', 'accepted', 'declined'], default: 'suggested' },
    respondedAt: Date,
  },
  { timestamps: true },
);

export const Recommendation = mongoose.model('Recommendation', recommendationSchema);
