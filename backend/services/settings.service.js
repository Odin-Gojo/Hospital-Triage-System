// backend/services/settings.service.js
import { Settings } from '../models/Settings.js';
import { logAudit } from './audit.service.js';

export async function getSettings() {
  let settings = await Settings.findOne();
  if (!settings) {
    settings = await Settings.create({
      approachingTurnThreshold: 2,
      defaultConsultMinutes: 15,
      noShowGraceMinutes: 10
    });
  }
  return settings.toJSON();
}

export async function updateSettings(data, actorId, ipAddress = '') {
  let settings = await Settings.findOne();
  if (!settings) {
    settings = new Settings();
  }

  if (data.approachingTurnThreshold !== undefined) {
    settings.approachingTurnThreshold = Math.max(1, Math.min(10, Number(data.approachingTurnThreshold)));
  }
  if (data.defaultConsultMinutes !== undefined) {
    settings.defaultConsultMinutes = Math.max(5, Math.min(60, Number(data.defaultConsultMinutes)));
  }
  if (data.noShowGraceMinutes !== undefined) {
    settings.noShowGraceMinutes = Math.max(3, Math.min(60, Number(data.noShowGraceMinutes)));
  }

  await settings.save();

  await logAudit({
    actorId,
    actorRole: 'admin',
    action: 'UPDATE_SETTINGS',
    targetType: 'Settings',
    targetId: settings.id,
    details: data,
    ipAddress
  });

  return settings.toJSON();
}
