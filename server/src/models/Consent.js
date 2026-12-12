import mongoose from 'mongoose';

const consentSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    recipientRole: { type: String, enum: ['mentor', 'counsellor'], required: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    supportCase: { type: mongoose.Schema.Types.ObjectId, ref: 'SupportCase' },
    fields: {
      signalSummary: { type: Boolean, default: false },
      scoreTrend: { type: Boolean, default: false },
      pressures: { type: Boolean, default: false },
      message: { type: Boolean, default: false },
    },
    allowEscalation: { type: Boolean, default: true },
    statement: String, // exact wording the student agreed to
    grantedAt: { type: Date, default: Date.now },
    revokedAt: Date,
  },
  { timestamps: true },
);

export const Consent = mongoose.model('Consent', consentSchema);
