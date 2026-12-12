import mongoose from 'mongoose';

const interactionSchema = new mongoose.Schema(
  {
    supportCase: { type: mongoose.Schema.Types.ObjectId, ref: 'SupportCase', required: true, index: true },
    staff: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    staffRole: String,
    kind: { type: String, enum: ['message', 'call', 'meeting', 'email', 'attempt'], required: true },
    summary: { type: String, maxlength: 1000, required: true },
    occurredAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const Interaction = mongoose.model('Interaction', interactionSchema);
