import mongoose from 'mongoose';

// Counsellor-only. No route serves these to students, mentors or administrators.
const noteSchema = new mongoose.Schema(
  {
    supportCase: { type: mongoose.Schema.Types.ObjectId, ref: 'SupportCase', required: true, index: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    counsellor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    body: { type: String, required: true, maxlength: 4000 },
  },
  { timestamps: true },
);

export const ConfidentialNote = mongoose.model('ConfidentialNote', noteSchema);
