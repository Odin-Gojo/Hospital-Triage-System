// backend/services/audit.service.js
import { AuditLog } from '../models/AuditLog.js';

export async function logAudit({
  actorId,
  actorRole = 'admin',
  action,
  targetType,
  targetId,
  details = {},
  ipAddress = ''
}) {
  try {
    const log = new AuditLog({
      actorId,
      actorRole,
      action,
      targetType,
      targetId: String(targetId),
      details,
      ipAddress
    });
    await log.save();
    return log;
  } catch (err) {
    console.error('[AuditLog Error] Failed to persist audit log:', err.message);
  }
}
