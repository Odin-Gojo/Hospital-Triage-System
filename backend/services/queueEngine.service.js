// backend/services/queueEngine.service.js
import { Queue } from '../models/Queue.js';
import { Appointment } from '../models/Appointment.js';
import { QueueEvent } from '../models/QueueEvent.js';
import { Consultation } from '../models/Consultation.js';
import { Doctor } from '../models/Doctor.js';
import { AppError } from '../middleware/errorHandler.middleware.js';
import { emitQueueUpdated, emitNotification } from '../socket/queueEvents.js';
import { Notification } from '../models/Notification.js';

// Valid status transitions (PRD.md §6.1 / FR-B8 / SRS.md §3.3)
const VALID_TRANSITIONS = {
  WAITING: ['CHECKED_IN', 'CANCELLED'],
  CHECKED_IN: ['CALLED', 'SKIPPED', 'CANCELLED', 'NO_SHOW'],
  CALLED: ['IN_PROGRESS', 'SKIPPED', 'NO_SHOW'],
  IN_PROGRESS: ['COMPLETED'],
  SKIPPED: ['CHECKED_IN', 'CANCELLED', 'NO_SHOW'],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: []
};

export async function getOrCreateQueue(doctorId, date) {
  let queue = await Queue.findOne({ doctorId, date });
  if (!queue) {
    queue = new Queue({
      doctorId,
      date,
      currentToken: 0,
      lastToken: 0,
      status: 'ACTIVE',
      counters: {
        waiting: 0,
        checkedIn: 0,
        called: 0,
        inProgress: 0,
        completed: 0,
        skipped: 0,
        cancelled: 0,
        noShow: 0,
        total: 0
      }
    });
    await queue.save();
  }
  return queue;
}

export async function refreshQueueCounters(doctorId, date) {
  const appointments = await Appointment.find({ doctorId, date });
  const queue = await getOrCreateQueue(doctorId, date);

  const counters = {
    waiting: 0,
    checkedIn: 0,
    called: 0,
    inProgress: 0,
    completed: 0,
    skipped: 0,
    cancelled: 0,
    noShow: 0,
    total: appointments.length
  };

  let maxToken = 0;
  for (const apt of appointments) {
    if (apt.tokenNumber > maxToken) maxToken = apt.tokenNumber;
    switch (apt.status) {
      case 'WAITING':
        counters.waiting++;
        break;
      case 'CHECKED_IN':
        counters.checkedIn++;
        break;
      case 'CALLED':
        counters.called++;
        break;
      case 'IN_PROGRESS':
        counters.inProgress++;
        break;
      case 'COMPLETED':
        counters.completed++;
        break;
      case 'SKIPPED':
        counters.skipped++;
        break;
      case 'CANCELLED':
        counters.cancelled++;
        break;
      case 'NO_SHOW':
        counters.noShow++;
        break;
    }
  }

  queue.counters = counters;
  queue.lastToken = maxToken;
  await queue.save();
  return { queue, appointments };
}

export async function getQueueState(doctorId, date) {
  const { queue, appointments } = await refreshQueueCounters(doctorId, date);
  return {
    queue: queue.toJSON(),
    appointments: appointments.map((a) => a.toJSON()),
    currentToken: queue.currentToken,
    status: queue.status,
    counters: queue.counters
  };
}

export async function checkInToken(appointmentId, actorId, actorRole = 'receptionist') {
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    throw new AppError('Appointment not found.', 404, 'NOT_FOUND');
  }

  const allowed = VALID_TRANSITIONS[appointment.status] || [];
  if (!allowed.includes('CHECKED_IN')) {
    throw new AppError(
      `Cannot check in token with status ${appointment.status}.`,
      400,
      'INVALID_TRANSITION'
    );
  }

  const prevStatus = appointment.status;
  appointment.status = 'CHECKED_IN';
  appointment.checkInTime = new Date();
  await appointment.save();

  // Log QueueEvent
  await QueueEvent.create({
    appointmentId: appointment._id,
    doctorId: appointment.doctorId,
    date: appointment.date,
    eventType: 'CHECKED_IN',
    previousStatus: prevStatus,
    newStatus: 'CHECKED_IN',
    actorId,
    actorRole,
    notes: 'Patient checked in at hospital desk.'
  });

  const { queue, appointments } = await refreshQueueCounters(appointment.doctorId, appointment.date);
  emitQueueUpdated(appointment.doctorId.toString(), appointment.date, queue.toJSON(), appointments);

  return appointment.toJSON();
}

export async function callNext(doctorId, date, actorId, actorRole = 'doctor') {
  const queue = await getOrCreateQueue(doctorId, date);

  if (queue.status === 'PAUSED') {
    throw new AppError('Queue is currently paused. Please resume the queue before calling patients.', 400, 'QUEUE_PAUSED');
  }

  // Find next eligible CHECKED_IN appointment (priority tokens first, then ascending tokenNumber)
  const candidate = await Appointment.findOne({
    doctorId,
    date,
    status: 'CHECKED_IN'
  }).sort({ priority: -1, tokenNumber: 1 });

  if (!candidate) {
    throw new AppError('No checked-in patients waiting in the queue.', 404, 'NO_WAITING_PATIENTS');
  }

  // ATOMIC CONDITIONAL UPDATE (FR-B9, SECURITY.md §5.5)
  // Prevents two staff sessions from calling or double-processing the same token
  const updatedApt = await Appointment.findOneAndUpdate(
    { _id: candidate._id, status: 'CHECKED_IN' },
    {
      $set: {
        status: 'CALLED',
        calledTime: new Date()
      }
    },
    { new: true }
  );

  if (!updatedApt) {
    throw new AppError(
      'Atomic update collision: That patient token was already called by another session.',
      409,
      'RACE_CONFLICT'
    );
  }

  // Record QueueEvent (FR-B10)
  await QueueEvent.create({
    appointmentId: updatedApt._id,
    doctorId,
    date,
    eventType: 'CALLED',
    previousStatus: 'CHECKED_IN',
    newStatus: 'CALLED',
    actorId,
    actorRole,
    notes: `Token #${updatedApt.tokenNumber} called to consultation room.`
  });

  // Update current token in Queue
  queue.currentToken = updatedApt.tokenNumber;
  await queue.save();

  const { queue: updatedQueue, appointments } = await refreshQueueCounters(doctorId, date);

  // Send turn push notification to patient (FR-B12)
  if (updatedApt.patientId) {
    const notif = await Notification.create({
      userId: updatedApt.patientId,
      appointmentId: updatedApt._id,
      title: 'Your Turn! Token Called',
      message: `Token #${updatedApt.tokenNumber} has been called. Please proceed to the doctor's room.`,
      type: 'QUEUE_ALERT'
    });
    emitNotification(updatedApt.patientId.toString(), notif.toJSON());
  }

  // Check approaching turns for subsequent waiting patients
  await triggerApproachingTurnAlerts(doctorId, date, updatedApt.tokenNumber);

  emitQueueUpdated(doctorId.toString(), date, updatedQueue.toJSON(), appointments);

  return updatedApt.toJSON();
}

export async function startConsultation(appointmentId, actorId, actorRole = 'doctor') {
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    throw new AppError('Appointment not found.', 404, 'NOT_FOUND');
  }

  if (appointment.status !== 'CALLED') {
    throw new AppError(
      `Cannot start consultation for an appointment in '${appointment.status}' state (must be CALLED).`,
      400,
      'INVALID_TRANSITION'
    );
  }

  const prevStatus = appointment.status;
  appointment.status = 'IN_PROGRESS';
  appointment.inProgressTime = new Date();
  await appointment.save();

  await QueueEvent.create({
    appointmentId: appointment._id,
    doctorId: appointment.doctorId,
    date: appointment.date,
    eventType: 'IN_PROGRESS',
    previousStatus: prevStatus,
    newStatus: 'IN_PROGRESS',
    actorId,
    actorRole,
    notes: `Consultation started for token #${appointment.tokenNumber}.`
  });

  const { queue, appointments } = await refreshQueueCounters(appointment.doctorId, appointment.date);
  emitQueueUpdated(appointment.doctorId.toString(), appointment.date, queue.toJSON(), appointments);

  return appointment.toJSON();
}

export async function completeConsultation(appointmentId, notes = '', actorId, actorRole = 'doctor') {
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    throw new AppError('Appointment not found.', 404, 'NOT_FOUND');
  }

  if (appointment.status !== 'IN_PROGRESS') {
    throw new AppError(
      `Cannot complete consultation with status '${appointment.status}' (must be IN_PROGRESS).`,
      400,
      'INVALID_TRANSITION'
    );
  }

  const prevStatus = appointment.status;
  const now = new Date();
  appointment.status = 'COMPLETED';
  appointment.completedTime = now;
  appointment.notes = notes || appointment.notes;
  await appointment.save();

  // Compute duration
  const startTime = appointment.inProgressTime || appointment.calledTime || now;
  const durationMinutes = Math.max(1, Math.round((now.getTime() - new Date(startTime).getTime()) / 60000));

  await Consultation.create({
    appointmentId: appointment._id,
    doctorId: appointment.doctorId,
    patientId: appointment.patientId,
    startTime,
    endTime: now,
    durationMinutes,
    notes: notes || ''
  });

  await QueueEvent.create({
    appointmentId: appointment._id,
    doctorId: appointment.doctorId,
    date: appointment.date,
    eventType: 'COMPLETED',
    previousStatus: prevStatus,
    newStatus: 'COMPLETED',
    actorId,
    actorRole,
    notes: `Consultation finished (${durationMinutes} min).`
  });

  const { queue, appointments } = await refreshQueueCounters(appointment.doctorId, appointment.date);

  // Send completion notification to patient
  if (appointment.patientId) {
    const notif = await Notification.create({
      userId: appointment.patientId,
      appointmentId: appointment._id,
      title: 'Consultation Complete',
      message: `Your consultation with Token #${appointment.tokenNumber} is marked complete. Feedback is welcome.`,
      type: 'CONSULTATION_COMPLETED'
    });
    emitNotification(appointment.patientId.toString(), notif.toJSON());
  }

  emitQueueUpdated(appointment.doctorId.toString(), appointment.date, queue.toJSON(), appointments);

  return appointment.toJSON();
}

export async function skipToken(appointmentId, actorId, actorRole = 'doctor') {
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    throw new AppError('Appointment not found.', 404, 'NOT_FOUND');
  }

  if (!['CALLED', 'CHECKED_IN'].includes(appointment.status)) {
    throw new AppError(
      `Cannot skip appointment with status '${appointment.status}'.`,
      400,
      'INVALID_TRANSITION'
    );
  }

  const prevStatus = appointment.status;
  appointment.status = 'SKIPPED';
  await appointment.save();

  await QueueEvent.create({
    appointmentId: appointment._id,
    doctorId: appointment.doctorId,
    date: appointment.date,
    eventType: 'SKIPPED',
    previousStatus: prevStatus,
    newStatus: 'SKIPPED',
    actorId,
    actorRole,
    notes: `Token #${appointment.tokenNumber} was skipped.`
  });

  const { queue, appointments } = await refreshQueueCounters(appointment.doctorId, appointment.date);
  emitQueueUpdated(appointment.doctorId.toString(), appointment.date, queue.toJSON(), appointments);

  return appointment.toJSON();
}

export async function recallToken(appointmentId, actorId, actorRole = 'doctor') {
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    throw new AppError('Appointment not found.', 404, 'NOT_FOUND');
  }

  if (appointment.status !== 'SKIPPED') {
    throw new AppError(
      `Cannot recall appointment with status '${appointment.status}' (must be SKIPPED).`,
      400,
      'INVALID_TRANSITION'
    );
  }

  const prevStatus = appointment.status;
  appointment.status = 'CHECKED_IN'; // Return to checked-in pool for re-calling
  await appointment.save();

  await QueueEvent.create({
    appointmentId: appointment._id,
    doctorId: appointment.doctorId,
    date: appointment.date,
    eventType: 'RECALLED',
    previousStatus: prevStatus,
    newStatus: 'CHECKED_IN',
    actorId,
    actorRole,
    notes: `Token #${appointment.tokenNumber} recalled into active queue.`
  });

  const { queue, appointments } = await refreshQueueCounters(appointment.doctorId, appointment.date);
  emitQueueUpdated(appointment.doctorId.toString(), appointment.date, queue.toJSON(), appointments);

  return appointment.toJSON();
}

export async function pauseQueue(doctorId, date, actorId, actorRole = 'doctor') {
  const queue = await getOrCreateQueue(doctorId, date);
  queue.status = 'PAUSED';
  queue.pausedAt = new Date();
  await queue.save();

  await QueueEvent.create({
    appointmentId: queue._id, // References queue
    doctorId,
    date,
    eventType: 'QUEUE_PAUSED',
    previousStatus: 'ACTIVE',
    newStatus: 'PAUSED',
    actorId,
    actorRole,
    notes: 'Doctor temporarily paused the consultation queue.'
  });

  const { queue: q, appointments } = await refreshQueueCounters(doctorId, date);
  emitQueueUpdated(doctorId.toString(), date, q.toJSON(), appointments);

  return q.toJSON();
}

export async function resumeQueue(doctorId, date, actorId, actorRole = 'doctor') {
  const queue = await getOrCreateQueue(doctorId, date);
  queue.status = 'ACTIVE';
  queue.pausedAt = null;
  await queue.save();

  await QueueEvent.create({
    appointmentId: queue._id,
    doctorId,
    date,
    eventType: 'QUEUE_RESUMED',
    previousStatus: 'PAUSED',
    newStatus: 'ACTIVE',
    actorId,
    actorRole,
    notes: 'Doctor resumed consultation queue.'
  });

  const { queue: q, appointments } = await refreshQueueCounters(doctorId, date);
  emitQueueUpdated(doctorId.toString(), date, q.toJSON(), appointments);

  return q.toJSON();
}

export async function estimateWait(doctorId, date, tokenNumber) {
  const doctor = await Doctor.findById(doctorId);
  const avgTime = doctor?.avgConsultationTime || 15;

  const queue = await getOrCreateQueue(doctorId, date);

  // Count checked-in/in-progress tokens ahead of this token
  const aheadCount = await Appointment.countDocuments({
    doctorId,
    date,
    status: { $in: ['CHECKED_IN', 'IN_PROGRESS', 'CALLED'] },
    tokenNumber: { $lt: tokenNumber }
  });

  // PRD §6.3: Always returned as a range, never a single decimal number (FR-B13)
  const minMinutes = Math.max(5, aheadCount * Math.max(8, avgTime - 4));
  const maxMinutes = Math.max(10, aheadCount * (avgTime + 6) + 5);

  return {
    patientsAhead: aheadCount,
    minMinutes,
    maxMinutes,
    formattedRange: `${minMinutes}–${maxMinutes} mins`
  };
}

// Trigger approaching turn alert if patients ahead is <= threshold (FR-B12)
async function triggerApproachingTurnAlerts(doctorId, date, currentTokenNumber) {
  const threshold = 2;

  const upcomingApts = await Appointment.find({
    doctorId,
    date,
    status: 'CHECKED_IN',
    tokenNumber: { $gt: currentTokenNumber }
  })
    .sort({ tokenNumber: 1 })
    .limit(threshold);

  for (let i = 0; i < upcomingApts.length; i++) {
    const apt = upcomingApts[i];
    const patientsAhead = i + 1;

    if (apt.patientId) {
      const notif = await Notification.create({
        userId: apt.patientId,
        appointmentId: apt._id,
        title: 'Your Turn is Approaching!',
        message: `Only ${patientsAhead} patient${patientsAhead > 1 ? 's' : ''} ahead of your Token #${apt.tokenNumber}. Please be near the consultation room.`,
        type: 'TURN_APPROACHING'
      });
      emitNotification(apt.patientId.toString(), notif.toJSON());
    }
  }
}
