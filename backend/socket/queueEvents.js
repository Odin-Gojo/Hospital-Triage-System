// backend/socket/queueEvents.js
import { getIO } from './index.js';

export function emitQueueUpdated(doctorId, date, queueData, appointments = []) {
  const io = getIO();
  if (!io) return;

  const room = `doctor:${doctorId}:${date}`;

  // Full payload for staff and authenticated patient subscribers
  const staffPayload = {
    doctorId,
    date,
    queue: queueData,
    appointments,
    timestamp: new Date().toISOString()
  };

  io.to(room).emit('QUEUE_UPDATED', staffPayload);

  // PII-stripped payload for public live display (FR-B15 / SECURITY.md §5.2)
  const piiFreeAppointments = appointments.map((apt) => ({
    tokenNumber: apt.tokenNumber,
    status: apt.status,
    priority: apt.priority,
    slotTime: apt.slotTime
  }));

  const publicPayload = {
    doctorId,
    date,
    currentToken: queueData.currentToken,
    status: queueData.status,
    counters: queueData.counters,
    tokens: piiFreeAppointments,
    timestamp: new Date().toISOString()
  };

  io.to(`live:${doctorId}`).emit('QUEUE_UPDATED', publicPayload);
}

export function emitNotification(userId, notification) {
  const io = getIO();
  if (!io || !userId) return;

  io.to(`user:${userId}`).emit('NOTIFICATION', notification);
}
