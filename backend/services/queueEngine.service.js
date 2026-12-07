// backend/services/queueEngine.service.js
import mongoose from 'mongoose';
import { Queue } from '../models/Queue.js';
import { Appointment } from '../models/Appointment.js';
import { QueueEvent } from '../models/QueueEvent.js';
import { Consultation } from '../models/Consultation.js';
import { Doctor } from '../models/Doctor.js';
import { Notification } from '../models/Notification.js';
import { AppError } from '../middleware/errorHandler.middleware.js';
import { emitQueueUpdated, emitNotification } from '../socket/queueEvents.js';
import { env } from '../config/env.js';

import { getSettings } from './settings.service.js';

// Valid status transitions (PRD §6.1 / FR-B8 / SRS §3.3 / D4)
export const VALID_TRANSITIONS = {
  WAITING: ['CHECKED_IN', 'CANCELLED'],
  CHECKED_IN: ['CALLED', 'SKIPPED', 'CANCELLED', 'NO_SHOW'],
  CALLED: ['IN_PROGRESS', 'SKIPPED', 'NO_SHOW'],
  IN_PROGRESS: ['COMPLETED'],
  SKIPPED: ['CHECKED_IN', 'CANCELLED', 'NO_SHOW'], // D4: Recall returns token to CHECKED_IN pool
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

  await getOrCreateQueue(doctorId, date).catch((err) => {
    if (err.code !== 11000) throw err;
  });
  const queue = await Queue.findOneAndUpdate(
    { doctorId, date },
    { $set: { counters }, $max: { lastToken: maxToken } },
    { new: true }
  );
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
  if (!mongoose.isValidObjectId(appointmentId)) {
    throw new AppError('Invalid appointment ID.', 400, 'INVALID_ID');
  }

  const now = new Date();
  // Atomic transition from WAITING to CHECKED_IN (S-05)
  const updatedApt = await Appointment.findOneAndUpdate(
    { _id: appointmentId, status: 'WAITING' },
    { $set: { status: 'CHECKED_IN', checkInTime: now } },
    { new: true }
  );

  if (!updatedApt) {
    const existing = await Appointment.findById(appointmentId);
    if (!existing) {
      throw new AppError('Appointment not found.', 404, 'NOT_FOUND');
    }
    throw new AppError(
      `Cannot check in token with status '${existing.status}'.`,
      409,
      'INVALID_TRANSITION'
    );
  }

  await QueueEvent.create({
    appointmentId: updatedApt._id,
    doctorId: updatedApt.doctorId,
    date: updatedApt.date,
    eventType: 'CHECKED_IN',
    previousStatus: 'WAITING',
    newStatus: 'CHECKED_IN',
    actorId,
    actorRole,
    notes: 'Patient checked in at hospital desk.'
  });

  const { queue, appointments } = await refreshQueueCounters(updatedApt.doctorId, updatedApt.date);
  await emitQueueUpdated(updatedApt.doctorId.toString(), updatedApt.date, queue.toJSON(), appointments);

  return updatedApt.toJSON();
}

export async function callNext(doctorId, date, actorId, actorRole = 'doctor', actorLinkedDoctorId = null) {
  if (actorRole === 'doctor' && (!actorLinkedDoctorId || actorLinkedDoctorId.toString() !== doctorId.toString())) {
    throw new AppError('Forbidden: You can only call patients from your own queue.', 403, 'FORBIDDEN');
  }

  const queue = await getOrCreateQueue(doctorId, date);

  if (queue.status === 'PAUSED') {
    throw new AppError('Queue is currently paused. Please resume the queue before calling patients.', 400, 'QUEUE_PAUSED');
  }

  // D5: Doctor may hold only ONE active patient at a time
  const activePatient = await Appointment.findOne({
    doctorId,
    date,
    status: { $in: ['CALLED', 'IN_PROGRESS'] }
  });

  if (activePatient) {
    throw new AppError(
      `Doctor already has an active patient (Token #${activePatient.tokenNumber} is ${activePatient.status}). Complete or skip before calling next.`,
      409,
      'ACTIVE_PATIENT_EXISTS'
    );
  }

  const now = new Date();
  // S-06 + D5: Atomic claim of the next eligible patient in ONE operation, backed by partial unique index
  let updatedApt;
  try {
    updatedApt = await Appointment.findOneAndUpdate(
      { doctorId, date, status: 'CHECKED_IN' },
      { $set: { status: 'CALLED', calledTime: now } },
      { sort: { priority: -1, tokenNumber: 1 }, new: true }
    );
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(
        'Doctor already has an active patient. Complete or skip before calling next.',
        409,
        'ACTIVE_PATIENT_EXISTS'
      );
    }
    throw err;
  }

  if (!updatedApt) {
    throw new AppError('No checked-in patients waiting in the queue.', 404, 'NO_WAITING_PATIENTS');
  }

  // Monotonic atomic update of currentToken (prevent moving backwards on race)
  await Queue.findOneAndUpdate(
    { doctorId, date },
    { $max: { currentToken: updatedApt.tokenNumber } }
  );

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

  const { queue: updatedQueue, appointments } = await refreshQueueCounters(doctorId, date);

  if (updatedApt.patientId) {
    const notif = await Notification.create({
      userId: updatedApt.patientId,
      appointmentId: updatedApt._id,
      title: 'Your Turn! Token Called',
      message: `Token #${updatedApt.tokenNumber} has been called. Please proceed to the consultation room.`,
      type: 'QUEUE_ALERT'
    });
    emitNotification(updatedApt.patientId.toString(), notif.toJSON());
  }

  // Alert approaching patients
  await triggerApproachingTurnAlerts(doctorId, date, updatedApt.tokenNumber);

  await emitQueueUpdated(doctorId.toString(), date, updatedQueue.toJSON(), appointments);

  return updatedApt.toJSON();
}

export async function startConsultation(appointmentId, doctorId, actorId, actorRole = 'doctor', actorLinkedDoctorId = null) {
  if (!mongoose.isValidObjectId(appointmentId)) {
    throw new AppError('Invalid appointment ID.', 400, 'INVALID_ID');
  }

  if (actorRole === 'doctor' && (!actorLinkedDoctorId || actorLinkedDoctorId.toString() !== doctorId.toString())) {
    throw new AppError('Forbidden: You can only start consultations for your own queue.', 403, 'FORBIDDEN');
  }

  const now = new Date();
  // Atomic transition CALLED -> IN_PROGRESS (S-05)
  const updatedApt = await Appointment.findOneAndUpdate(
    { _id: appointmentId, doctorId, status: 'CALLED' },
    { $set: { status: 'IN_PROGRESS', inProgressTime: now } },
    { new: true }
  );

  if (!updatedApt) {
    const existing = await Appointment.findById(appointmentId);
    if (!existing) throw new AppError('Appointment not found.', 404, 'NOT_FOUND');
    if (existing.doctorId.toString() !== doctorId.toString()) {
      throw new AppError('Forbidden: Appointment belongs to a different doctor.', 403, 'FORBIDDEN');
    }
    throw new AppError(
      `Cannot start consultation for an appointment in '${existing.status}' state (must be CALLED).`,
      409,
      'INVALID_TRANSITION'
    );
  }

  await QueueEvent.create({
    appointmentId: updatedApt._id,
    doctorId: updatedApt.doctorId,
    date: updatedApt.date,
    eventType: 'IN_PROGRESS',
    previousStatus: 'CALLED',
    newStatus: 'IN_PROGRESS',
    actorId,
    actorRole,
    notes: `Consultation started for token #${updatedApt.tokenNumber}.`
  });

  const { queue, appointments } = await refreshQueueCounters(updatedApt.doctorId, updatedApt.date);
  await emitQueueUpdated(updatedApt.doctorId.toString(), updatedApt.date, queue.toJSON(), appointments);

  return updatedApt.toJSON();
}

export async function completeConsultation(appointmentId, doctorId, notes = '', actorId, actorRole = 'doctor', actorLinkedDoctorId = null) {
  if (!mongoose.isValidObjectId(appointmentId)) {
    throw new AppError('Invalid appointment ID.', 400, 'INVALID_ID');
  }

  if (actorRole === 'doctor' && (!actorLinkedDoctorId || actorLinkedDoctorId.toString() !== doctorId.toString())) {
    throw new AppError('Forbidden: You can only complete consultations for your own queue.', 403, 'FORBIDDEN');
  }

  const now = new Date();
  // Atomic transition IN_PROGRESS -> COMPLETED (S-05)
  const updatedApt = await Appointment.findOneAndUpdate(
    { _id: appointmentId, doctorId, status: 'IN_PROGRESS' },
    { $set: { status: 'COMPLETED', completedTime: now, notes: notes || '' } },
    { new: true }
  );

  if (!updatedApt) {
    const existing = await Appointment.findById(appointmentId);
    if (!existing) throw new AppError('Appointment not found.', 404, 'NOT_FOUND');
    if (existing.doctorId.toString() !== doctorId.toString()) {
      throw new AppError('Forbidden: Appointment belongs to a different doctor.', 403, 'FORBIDDEN');
    }
    throw new AppError(
      `Cannot complete consultation with status '${existing.status}' (must be IN_PROGRESS).`,
      409,
      'INVALID_TRANSITION'
    );
  }

  const startTime = updatedApt.inProgressTime || updatedApt.calledTime || now;
  const durationMinutes = Math.max(1, Math.round((now.getTime() - new Date(startTime).getTime()) / 60000));

  // Create Consultation only after atomic update succeeds
  await Consultation.create({
    appointmentId: updatedApt._id,
    doctorId: updatedApt.doctorId,
    patientId: updatedApt.patientId,
    startTime,
    endTime: now,
    durationMinutes,
    notes: notes || ''
  });

  await QueueEvent.create({
    appointmentId: updatedApt._id,
    doctorId: updatedApt.doctorId,
    date: updatedApt.date,
    eventType: 'COMPLETED',
    previousStatus: 'IN_PROGRESS',
    newStatus: 'COMPLETED',
    actorId,
    actorRole,
    notes: `Consultation finished (${durationMinutes} min).`
  });

  const { queue, appointments } = await refreshQueueCounters(updatedApt.doctorId, updatedApt.date);

  if (updatedApt.patientId) {
    const notif = await Notification.create({
      userId: updatedApt.patientId,
      appointmentId: updatedApt._id,
      title: 'Consultation Complete',
      message: `Your consultation with Token #${updatedApt.tokenNumber} is marked complete. Feedback is welcome.`,
      type: 'CONSULTATION_COMPLETED'
    });
    emitNotification(updatedApt.patientId.toString(), notif.toJSON());
  }

  await emitQueueUpdated(updatedApt.doctorId.toString(), updatedApt.date, queue.toJSON(), appointments);

  return updatedApt.toJSON();
}

export async function skipToken(appointmentId, doctorId, actorId, actorRole = 'doctor', actorLinkedDoctorId = null) {
  if (!mongoose.isValidObjectId(appointmentId)) {
    throw new AppError('Invalid appointment ID.', 400, 'INVALID_ID');
  }

  if (actorRole === 'doctor' && (!actorLinkedDoctorId || actorLinkedDoctorId.toString() !== doctorId.toString())) {
    throw new AppError('Forbidden: You can only skip tokens from your own queue.', 403, 'FORBIDDEN');
  }

  // Atomic transition from CALLED or CHECKED_IN to SKIPPED (S-05)
  const updatedApt = await Appointment.findOneAndUpdate(
    { _id: appointmentId, doctorId, status: { $in: ['CALLED', 'CHECKED_IN'] } },
    { $set: { status: 'SKIPPED' } },
    { new: true }
  );

  if (!updatedApt) {
    const existing = await Appointment.findById(appointmentId);
    if (!existing) throw new AppError('Appointment not found.', 404, 'NOT_FOUND');
    if (existing.doctorId.toString() !== doctorId.toString()) {
      throw new AppError('Forbidden: Appointment belongs to a different doctor.', 403, 'FORBIDDEN');
    }
    throw new AppError(
      `Cannot skip appointment with status '${existing.status}'.`,
      409,
      'INVALID_TRANSITION'
    );
  }

  await QueueEvent.create({
    appointmentId: updatedApt._id,
    doctorId: updatedApt.doctorId,
    date: updatedApt.date,
    eventType: 'SKIPPED',
    previousStatus: updatedApt.status === 'SKIPPED' ? 'CALLED' : 'CHECKED_IN',
    newStatus: 'SKIPPED',
    actorId,
    actorRole,
    notes: `Token #${updatedApt.tokenNumber} was skipped.`
  });

  const { queue, appointments } = await refreshQueueCounters(updatedApt.doctorId, updatedApt.date);
  await emitQueueUpdated(updatedApt.doctorId.toString(), updatedApt.date, queue.toJSON(), appointments);

  return updatedApt.toJSON();
}

export async function recallToken(appointmentId, doctorId, actorId, actorRole = 'doctor', actorLinkedDoctorId = null) {
  if (!mongoose.isValidObjectId(appointmentId)) {
    throw new AppError('Invalid appointment ID.', 400, 'INVALID_ID');
  }

  if (actorRole === 'doctor' && (!actorLinkedDoctorId || actorLinkedDoctorId.toString() !== doctorId.toString())) {
    throw new AppError('Forbidden: You can only recall tokens into your own queue.', 403, 'FORBIDDEN');
  }

  // D4: Recall transitions SKIPPED -> CHECKED_IN (re-enters pool)
  const updatedApt = await Appointment.findOneAndUpdate(
    { _id: appointmentId, doctorId, status: 'SKIPPED' },
    { $set: { status: 'CHECKED_IN' } },
    { new: true }
  );

  if (!updatedApt) {
    const existing = await Appointment.findById(appointmentId);
    if (!existing) throw new AppError('Appointment not found.', 404, 'NOT_FOUND');
    if (existing.doctorId.toString() !== doctorId.toString()) {
      throw new AppError('Forbidden: Appointment belongs to a different doctor.', 403, 'FORBIDDEN');
    }
    throw new AppError(
      `Cannot recall appointment with status '${existing.status}' (must be SKIPPED).`,
      409,
      'INVALID_TRANSITION'
    );
  }

  await QueueEvent.create({
    appointmentId: updatedApt._id,
    doctorId: updatedApt.doctorId,
    date: updatedApt.date,
    eventType: 'RECALLED',
    previousStatus: 'SKIPPED',
    newStatus: 'CHECKED_IN',
    actorId,
    actorRole,
    notes: `Token #${updatedApt.tokenNumber} recalled into active checked-in pool.`
  });

  const { queue, appointments } = await refreshQueueCounters(updatedApt.doctorId, updatedApt.date);
  await emitQueueUpdated(updatedApt.doctorId.toString(), updatedApt.date, queue.toJSON(), appointments);

  return updatedApt.toJSON();
}

export async function markNoShow(appointmentId, doctorId, actorId, actorRole = 'doctor', actorLinkedDoctorId = null) {
  if (!mongoose.isValidObjectId(appointmentId)) {
    throw new AppError('Invalid appointment ID.', 400, 'INVALID_ID');
  }

  if (actorRole === 'doctor' && (!actorLinkedDoctorId || actorLinkedDoctorId.toString() !== doctorId.toString())) {
    throw new AppError('Forbidden: You can only mark no-show for your own queue.', 403, 'FORBIDDEN');
  }

  // Atomic transition from CALLED or CHECKED_IN to NO_SHOW (B-01)
  const updatedApt = await Appointment.findOneAndUpdate(
    { _id: appointmentId, doctorId, status: { $in: ['CALLED', 'CHECKED_IN'] } },
    { $set: { status: 'NO_SHOW' } },
    { new: true }
  );

  if (!updatedApt) {
    const existing = await Appointment.findById(appointmentId);
    if (!existing) throw new AppError('Appointment not found.', 404, 'NOT_FOUND');
    if (existing.doctorId.toString() !== doctorId.toString()) {
      throw new AppError('Forbidden: Appointment belongs to a different doctor.', 403, 'FORBIDDEN');
    }
    throw new AppError(
      `Cannot mark appointment with status '${existing.status}' as NO_SHOW.`,
      409,
      'INVALID_TRANSITION'
    );
  }

  await QueueEvent.create({
    appointmentId: updatedApt._id,
    doctorId: updatedApt.doctorId,
    date: updatedApt.date,
    eventType: 'NO_SHOW',
    previousStatus: 'CALLED',
    newStatus: 'NO_SHOW',
    actorId,
    actorRole,
    notes: `Token #${updatedApt.tokenNumber} marked as NO_SHOW.`
  });

  const { queue, appointments } = await refreshQueueCounters(updatedApt.doctorId, updatedApt.date);

  if (updatedApt.patientId) {
    const notif = await Notification.create({
      userId: updatedApt.patientId,
      appointmentId: updatedApt._id,
      title: 'Appointment Marked No-Show',
      message: `Token #${updatedApt.tokenNumber} was marked as No-Show after not responding.`,
      type: 'QUEUE_ALERT'
    });
    emitNotification(updatedApt.patientId.toString(), notif.toJSON());
  }

  await emitQueueUpdated(updatedApt.doctorId.toString(), updatedApt.date, queue.toJSON(), appointments);

  return updatedApt.toJSON();
}

export async function pauseQueue(doctorId, date, actorId, actorRole = 'doctor', actorLinkedDoctorId = null) {
  if (actorRole === 'doctor' && (!actorLinkedDoctorId || actorLinkedDoctorId.toString() !== doctorId.toString())) {
    throw new AppError('Forbidden: You can only pause your own queue.', 403, 'FORBIDDEN');
  }

  const queue = await getOrCreateQueue(doctorId, date);
  queue.status = 'PAUSED';
  queue.pausedAt = new Date();
  await queue.save();

  // S-11: appointmentId is null for queue-level events
  await QueueEvent.create({
    appointmentId: null,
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
  await emitQueueUpdated(doctorId.toString(), date, q.toJSON(), appointments);

  return q.toJSON();
}

export async function resumeQueue(doctorId, date, actorId, actorRole = 'doctor', actorLinkedDoctorId = null) {
  if (actorRole === 'doctor' && (!actorLinkedDoctorId || actorLinkedDoctorId.toString() !== doctorId.toString())) {
    throw new AppError('Forbidden: You can only resume your own queue.', 403, 'FORBIDDEN');
  }

  const queue = await getOrCreateQueue(doctorId, date);
  queue.status = 'ACTIVE';
  queue.pausedAt = null;
  await queue.save();

  // S-11: appointmentId is null for queue-level events
  await QueueEvent.create({
    appointmentId: null,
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
  await emitQueueUpdated(doctorId.toString(), date, q.toJSON(), appointments);

  return q.toJSON();
}

export async function estimateWait(doctorId, date, tokenNumber) {
  const doctor = await Doctor.findById(doctorId);
  const avgTime = doctor?.avgConsultationTime || 15;

  const aheadCount = await Appointment.countDocuments({
    doctorId,
    date,
    status: { $in: ['CHECKED_IN', 'IN_PROGRESS', 'CALLED'] },
    tokenNumber: { $lt: tokenNumber }
  });

  const minMinutes = Math.max(5, aheadCount * Math.max(8, avgTime - 4));
  const maxMinutes = Math.max(10, aheadCount * (avgTime + 6) + 5);

  return {
    patientsAhead: aheadCount,
    minMinutes,
    maxMinutes,
    formattedRange: `${minMinutes}–${maxMinutes} mins`
  };
}

// B-01: Automatic No-Show sweeper for CALLED appointments older than grace period
export async function sweepNoShows(customGraceMinutes = null) {
  let graceMinutes = customGraceMinutes;
  if (!graceMinutes) {
    try {
      const settings = await getSettings();
      graceMinutes = settings.noShowGraceMinutes || 10;
    } catch {
      graceMinutes = env.NO_SHOW_GRACE_MINUTES || 10;
    }
  }

  const cutoff = new Date(Date.now() - graceMinutes * 60000);

  const staleCalledApts = await Appointment.find({
    status: 'CALLED',
    calledTime: { $lt: cutoff }
  });

  for (const apt of staleCalledApts) {
    // Atomic update to NO_SHOW
    const updatedApt = await Appointment.findOneAndUpdate(
      { _id: apt._id, status: 'CALLED' },
      { $set: { status: 'NO_SHOW' } },
      { new: true }
    );

    if (updatedApt) {
      await QueueEvent.create({
        appointmentId: updatedApt._id,
        doctorId: updatedApt.doctorId,
        date: updatedApt.date,
        eventType: 'NO_SHOW',
        previousStatus: 'CALLED',
        newStatus: 'NO_SHOW',
        actorId: null,
        actorRole: 'system',
        notes: `Automatically marked NO_SHOW after exceeding grace period of ${graceMinutes} minutes.`
      });

      const { queue, appointments } = await refreshQueueCounters(updatedApt.doctorId, updatedApt.date);

      if (updatedApt.patientId) {
        const notif = await Notification.create({
          userId: updatedApt.patientId,
          appointmentId: updatedApt._id,
          title: 'Missed Turn — Marked No-Show',
          message: `Your token #${updatedApt.tokenNumber} was marked as No-Show. Please visit the reception desk to re-enter.`,
          type: 'QUEUE_ALERT'
        });
        emitNotification(updatedApt.patientId.toString(), notif.toJSON());
      }

      await emitQueueUpdated(updatedApt.doctorId.toString(), updatedApt.date, queue.toJSON(), appointments);
    }
  }
}

let sweeperInterval = null;
export function startNoShowSweeper(intervalMs = 60000) {
  if (sweeperInterval) clearInterval(sweeperInterval);
  sweeperInterval = setInterval(() => {
    sweepNoShows().catch((err) => console.error('[NoShowSweeper Error]', err.message));
  }, intervalMs);
}

export function stopNoShowSweeper() {
  if (sweeperInterval) {
    clearInterval(sweeperInterval);
    sweeperInterval = null;
  }
}

async function triggerApproachingTurnAlerts(doctorId, date, currentTokenNumber) {
  let threshold = 2;
  try {
    const settings = await getSettings();
    threshold = settings.approachingTurnThreshold || 2;
  } catch {
    threshold = env.APPROACHING_TURN_THRESHOLD || 2;
  }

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
      // Check if already notified for this exact position
      const alreadySent = await Notification.findOne({
        userId: apt.patientId,
        appointmentId: apt._id,
        type: 'TURN_APPROACHING',
        message: { $regex: `${patientsAhead} patient` }
      });

      if (!alreadySent) {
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
}
