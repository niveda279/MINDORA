import mongoose from 'mongoose';

export const CASE_STATUSES = ['New', 'Contacted', 'In Progress', 'Resolved'];
const { ObjectId } = mongoose.Schema.Types;

const followUpSchema = new mongoose.Schema({
  dueAt: { type: Date, required: true },
  note: { type: String, maxlength: 500 },
  createdBy: { type: ObjectId, ref: 'User' },
  completedAt: Date,
  outcome: { type: String, maxlength: 500 },
});

const timelineSchema = new mongoose.Schema(
  {
    at: { type: Date, default: Date.now },
    type: String,
    actorRole: String,
    actorName: String,
    text: String,
    visibleToStudent: { type: Boolean, default: true },
  },
  { _id: false },
);

const supportCaseSchema = new mongoose.Schema(
  {
    student: { type: ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['mentor', 'counsellor', 'urgent'], required: true },
    source: { type: String, enum: ['signal', 'self', 'urgent', 'appointment'], required: true },
    priority: { type: String, enum: ['urgent', 'high', 'standard'], default: 'standard' },
    status: { type: String, enum: CASE_STATUSES, default: 'New', index: true },
    assignedTo: { type: ObjectId, ref: 'User', index: true },
    assignedRole: { type: String, enum: ['mentor', 'counsellor'] },
    signal: { type: ObjectId, ref: 'Signal' },
    consent: { type: ObjectId, ref: 'Consent' },
    // Only what the student consented to share, copied at request time.
    shared: {
      signal: {
        level: String,
        reasons: [String],
        needs: [String],
        recommendedAction: String,
        comparison: Object,
        indicators: Array,
      },
      trend: [
        new mongoose.Schema(
          { day: String, mood: Number, stress: Number, sleep: Number, motivation: Number, energy: Number },
          { _id: false },
        ),
      ],
      pressures: [String],
      message: String,
    },
    aiSummary: { text: String, source: { type: String, enum: ['ai', 'template'] }, generatedAt: Date },
    urgent: { phone: String, location: String, canTalkNow: Boolean },
    contactedAt: Date,
    studentResponse: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' },
    escalation: {
      escalated: { type: Boolean, default: false },
      at: Date,
      reason: String,
      auto: Boolean,
      from: { type: ObjectId, ref: 'User' },
      level: { type: String, enum: ['counselling-team', 'external-referral'] },
    },
    followUps: [followUpSchema],
    resolvedAt: Date,
    resolutionNote: { type: String, maxlength: 500 },
    feedback: {
      helped: { type: String, enum: ['yes', 'somewhat', 'no'] },
      comment: { type: String, maxlength: 500 },
      at: Date,
    },
    timeline: [timelineSchema],
  },
  { timestamps: true },
);

export const SupportCase = mongoose.model('SupportCase', supportCaseSchema);
