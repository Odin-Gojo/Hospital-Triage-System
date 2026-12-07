// backend/services/appointment.service.js
import mongoose from 'mongoose';
import { Appointment } from '../models/Appointment.js';
import { Doctor } from '../models/Doctor.js';
import { QueueEvent } from '../models/QueueEvent.js';
import { Feedback } from '../models/Feedback.js';
import { Notification } from '../models/Notification.js';
import { Queue } from '../models/Queue.js';
import { AppError } from '../middleware/errorHandler.middleware.js';
import { refreshQueueCounters, getOrCreateQueue } from './queueEngine.service.js';
import { emitQueueUpdated, emitNotification } from '../socket/queueEvents.js';

export async function bookAppointment({
  patientId,
  patientName,
  patientPhone,
  doctorId,
  date,
  slotTime = '09:00 AM',
  priority = false,
  type = 'ONLINE'
}) {
  const doctor = await Doctor.findById(doctorId);
  if (!doctor) {
    throw new AppError('Doctor not found.', 404, 'NOT_FOUND');
  }

  // Pre-check for duplicate active token (FR-B7)
  const existingActive = await Appointment.findOne({
    patientId,
    doctorId,
    date,
    status: { $in: ['WAITING', 'CHECKED_IN', 'CALLED', 'IN_PROGRESS'] }
  });

  if (existingActive) {
    throw new AppError(
      `You already hold an active token (#${existingActive.tokenNumber}) for this doctor today.`,
      400,
      'DUPLICATE_ACTIVE_TOKEN'
    );
  }

  // Ensure queue document exists before atomic $inc allocation
  try {
    await getOrCreateQueue(doctorId, date);
  } catch (err) {
    if (err.code !== 11000) throw err;
  }

  // S-04: Atomic sequential token allocation + retry up to 3 times on token collision race
  let appointment = null;
  let attempts = 0;
  const maxAttempts = 3;

  while (attempts < maxAttempts) {
    attempts++;
    const updatedQueue = await Queue.findOneAndUpdate(
      { doctorId, date },
      { $inc: { lastToken: 1 } },
      { new: true }
    );
    const tokenNumber = updatedQueue ? updatedQueue.lastToken : 1;

    try {
      const newApt = new Appointment({
        patientId,
        patientName,
        patientPhone,
        doctorId,
        hospitalId: doctor.hospitalId,
        departmentId: doctor.departmentId,
        date,
        tokenNumber,
        priority: Boolean(priority),
        status: 'WAITING',
        type,
        slotTime,
        bookingTime: new Date()
      });

      await newApt.save();
      appointment = newApt;
      break;
    } catch (err) {
      // If partial unique index for active token violated, map immediately
      if (err.code === 11000 && err.keyPattern?.patientId && err.keyPattern?.doctorId && err.keyPattern?.date) {
        throw new AppError(
          'You already hold an active token for this doctor today.',
          400,
          'DUPLICATE_ACTIVE_TOKEN'
        );
      }
      // If token collision race, sync Queue.lastToken and retry
      if (err.code === 11000 && err.keyPattern?.tokenNumber) {
        const highest = await Appointment.findOne({ doctorId, date }).sort({ tokenNumber: -1 });
        if (highest) {
          await Queue.updateOne(
            { doctorId, date, lastToken: { $lt: highest.tokenNumber } },
            { $set: { lastToken: highest.tokenNumber } }
          );
        }
        if (attempts >= maxAttempts) {
          throw new AppError('Token collision occurred during high traffic. Please retry.', 409, 'TOKEN_COLLISION');
        }
        continue;
      }
      throw err;
    }
  }

  // Record QueueEvent
  await QueueEvent.create({
    appointmentId: appointment._id,
    doctorId,
    date,
    eventType: 'BOOKED',
    previousStatus: null,
    newStatus: 'WAITING',
    actorId: patientId,
    actorRole: 'patient',
    notes: `Token #${appointment.tokenNumber} booked (${type}).`
  });

  const { queue, appointments } = await refreshQueueCounters(doctorId, date);
  await emitQueueUpdated(doctorId.toString(), date, queue.toJSON(), appointments);

  // Send confirmation notification
  if (patientId) {
    const notif = await Notification.create({
      userId: patientId,
      appointmentId: appointment._id,
      title: 'Appointment Booked',
      message: `Token #${appointment.tokenNumber} booked with Dr. ${doctor.name} for ${date} at ${slotTime}.`,
      type: 'APPOINTMENT_CONFIRMED'
    });
    emitNotification(patientId.toString(), notif.toJSON());
  }

  return appointment.toJSON();
}

export async function getMyAppointments(patientId, { page, limit } = {}) {
  const query = Appointment.find({ patientId })
    .populate('doctorId', 'name qualification roomNumber consultationFee avgConsultationTime image')
    .populate('departmentId', 'name color icon')
    .populate('hospitalId', 'name address')
    .sort({ createdAt: -1 });

  if (page || limit) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (safePage - 1) * safeLimit;
    const [items, total] = await Promise.all([
      query.skip(skip).limit(safeLimit),
      Appointment.countDocuments({ patientId })
    ]);
    return {
      items,
      total,
      page: safePage,
      limit: safeLimit,
      paginated: true
    };
  }

  return query;
}

export async function getAppointmentById(id, requester) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid appointment ID.', 400, 'INVALID_ID');
  }

  const appointment = await Appointment.findById(id)
    .populate('doctorId', 'name qualification roomNumber consultationFee avgConsultationTime image phone email')
    .populate('departmentId', 'name color icon')
    .populate('hospitalId', 'name address contact');

  if (!appointment) {
    throw new AppError('Appointment not found.', 404, 'NOT_FOUND');
  }

  // Row-level scoping checks: fail closed (S-02 / SECURITY.md §4.2)
  if (requester.role === 'patient') {
    if (appointment.patientId.toString() !== requester.id.toString()) {
      throw new AppError('Forbidden: You cannot access appointments belonging to other patients.', 403, 'FORBIDDEN');
    }
  } else if (requester.role === 'doctor') {
    const appointmentDocId = appointment.doctorId?._id?.toString() || appointment.doctorId?.toString();
    if (!requester.linkedDoctorId || appointmentDocId !== requester.linkedDoctorId.toString()) {
      throw new AppError('Forbidden: You can only access appointments in your own queue.', 403, 'FORBIDDEN');
    }
  } else if (!['receptionist', 'admin'].includes(requester.role)) {
    throw new AppError('Forbidden: Access denied.', 403, 'FORBIDDEN');
  }

  return appointment;
}

export async function cancelAppointment(id, requester) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid appointment ID.', 400, 'INVALID_ID');
  }

  const existing = await Appointment.findById(id);
  if (!existing) {
    throw new AppError('Appointment not found.', 404, 'NOT_FOUND');
  }

  // Patient can only cancel their own appointment
  if (requester.role === 'patient' && existing.patientId.toString() !== requester.id.toString()) {
    throw new AppError('Forbidden: You can only cancel your own appointments.', 403, 'FORBIDDEN');
  }

  // Doctor can only cancel appointments in their own queue
  if (requester.role === 'doctor') {
    if (!requester.linkedDoctorId || existing.doctorId.toString() !== requester.linkedDoctorId.toString()) {
      throw new AppError('Forbidden: You can only cancel appointments in your own queue.', 403, 'FORBIDDEN');
    }
  }

  // Atomic cancellation (S-05)
  const updatedApt = await Appointment.findOneAndUpdate(
    { _id: id, status: { $in: ['WAITING', 'CHECKED_IN'] } },
    { $set: { status: 'CANCELLED' } },
    { new: true }
  );

  if (!updatedApt) {
    throw new AppError(
      `Cannot cancel appointment with status '${existing.status}'.`,
      400,
      'CANNOT_CANCEL'
    );
  }

  await QueueEvent.create({
    appointmentId: updatedApt._id,
    doctorId: updatedApt.doctorId,
    date: updatedApt.date,
    eventType: 'CANCELLED',
    previousStatus: existing.status,
    newStatus: 'CANCELLED',
    actorId: requester.id,
    actorRole: requester.role,
    notes: 'Appointment cancelled by user.'
  });

  const { queue, appointments } = await refreshQueueCounters(updatedApt.doctorId, updatedApt.date);
  await emitQueueUpdated(updatedApt.doctorId.toString(), updatedApt.date, queue.toJSON(), appointments);

  return updatedApt.toJSON();
}

export async function submitFeedback({ appointmentId, patientId, rating, comment }) {
  if (!mongoose.isValidObjectId(appointmentId)) {
    throw new AppError('Invalid appointment ID.', 400, 'INVALID_ID');
  }

  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    throw new AppError('Appointment not found.', 404, 'NOT_FOUND');
  }

  if (appointment.patientId.toString() !== patientId.toString()) {
    throw new AppError('Forbidden: Cannot submit feedback on an appointment you do not own.', 403, 'FORBIDDEN');
  }

  if (appointment.status !== 'COMPLETED') {
    throw new AppError('Feedback can only be submitted for completed consultations.', 400, 'NOT_COMPLETED');
  }

  if (!rating || rating < 1 || rating > 5) {
    throw new AppError('Rating must be an integer between 1 and 5.', 400, 'INVALID_RATING');
  }

  const existing = await Feedback.findOne({ appointmentId });
  if (existing) {
    throw new AppError('Feedback has already been submitted for this appointment.', 409, 'FEEDBACK_EXISTS');
  }

  const feedback = new Feedback({
    appointmentId,
    patientId,
    doctorId: appointment.doctorId,
    rating,
    comment
  });

  await feedback.save();
  return feedback.toJSON();
}
