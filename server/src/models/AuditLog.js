import mongoose from 'mongoose';

// Metadata only: never store reflection text, note bodies or message content here.
const auditSchema = new mongoose.Schema({
  at: { type: Date, default: Date.now, index: true },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  actorRole: String,
  action: { type: String, required: true },
  targetType: String,
  targetId: String,
  meta: Object,
  ip: String,
});

export const AuditLog = mongoose.model('AuditLog', auditSchema);
