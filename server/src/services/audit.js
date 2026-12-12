import { AuditLog } from '../models/index.js';

/** Records a sensitive action. Pass identifiers and counts only, never private text. */
export async function audit(req, action, { targetType, targetId, meta } = {}) {
  try {
    await AuditLog.create({
      actor: req?.user?._id,
      actorRole: req?.user?.role,
      action,
      targetType,
      targetId: targetId ? String(targetId) : undefined,
      meta,
      ip: req?.ip,
    });
  } catch (err) {
    console.error('[audit] failed to record', action, err.message);
  }
}
