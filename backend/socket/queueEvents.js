// backend/socket/queueEvents.js
import { getIO } from './index.js';

export async function emitQueueUpdated(doctorId, date, queueData, appointments = []) {
  const io = getIO();
  if (!io) return;

  const docIdStr = doctorId?.toString();
  const queueObj = queueData.toJSON ? queueData.toJSON() : queueData;
  const aptList = appointments.map((a) => (a.toJSON ? a.toJSON() : a));

  // 1. Staff Room: staff:doctor:<id>:<date>
  // Doctors and Admins receive full appointments including notes; Receptionists do not receive notes (S-01 / S-02)
  const staffRoom = `staff:doctor:${docIdStr}:${date}`;
  try {
    const sockets = await io.in(staffRoom).fetchSockets();
    for (const s of sockets) {
      const hasNotesAccess = s.user?.role === 'doctor' || s.user?.role === 'admin';
      const scopedApts = hasNotesAccess
        ? aptList
        : aptList.map(({ notes, ...rest }) => rest);

      s.emit('QUEUE_UPDATED', {
        doctorId: docIdStr,
        date,
        queue: queueObj,
        appointments: scopedApts,
        timestamp: new Date().toISOString()
      });
    }
  } catch {
    // If fetchSockets is unsupported or fails, fall back to safe sanitized broadcast
    io.to(staffRoom).emit('QUEUE_UPDATED', {
      doctorId: docIdStr,
      date,
      queue: queueObj,
      appointments: aptList.map(({ notes, ...rest }) => rest),
      timestamp: new Date().toISOString()
    });
  }

  // 2. Patient Room & Public Live Room: doctor:<id>:<date> and live:<id>
  // Strictly PII-free: tokenNumber, status, slotTime (no patientName, no patientPhone, no notes, no priority per S-12)
  const piiFreeTokens = aptList.map((apt) => ({
    tokenNumber: apt.tokenNumber,
    status: apt.status,
    slotTime: apt.slotTime
  }));

  const publicPayload = {
    doctorId: docIdStr,
    date,
    currentToken: queueObj.currentToken,
    status: queueObj.status,
    counters: queueObj.counters,
    tokens: piiFreeTokens,
    timestamp: new Date().toISOString()
  };

  io.to(`doctor:${docIdStr}:${date}`).emit('QUEUE_UPDATED', publicPayload);
  io.to(`live:${docIdStr}`).emit('QUEUE_UPDATED', publicPayload);
}

export function emitNotification(userId, notification) {
  const io = getIO();
  if (!io || !userId) return;

  const notifObj = notification.toJSON ? notification.toJSON() : notification;
  io.to(`user:${userId.toString()}`).emit('NOTIFICATION', notifObj);
}
