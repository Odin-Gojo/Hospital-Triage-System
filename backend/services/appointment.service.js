// backend/services/appointment.service.js
import { Appointment } from '../models/Appointment.js';
import { Doctor } from '../models/Doctor.js';
import { QueueEvent } from '../models/QueueEvent.js';
import { Feedback } from '../models/Feedback.js';
import { Notification } from '../models/Notification.js';
import { AppError } from '../middleware/errorHandler.middleware.js';
import { refreshQueueCounters } from './queueEngine.service.js';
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

  // Prevent duplicate active token for the same patient/doctor/date (FR-B7)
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

  // Generate unique sequential token number per doctor per date (FR-B6)
  const lastAppointment = await Appointment.findOne({ doctorId, date }).sort({ tokenNumber: -1 });
  const tokenNumber = lastAppointment ? lastAppointment.tokenNumber + 1 : 1;

  const appointment = new Appointment({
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

  await appointment.save();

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
    notes: `Token #${tokenNumber} booked (${type}).`
  });

  const { queue, appointments } = await refreshQueueCounters(doctorId, date);
  emitQueueUpdated(doctorId.toString(), date, queue.toJSON(), appointments);

  // Send confirmation notification
  const notif = await Notification.create({
    userId: patientId,
    appointmentId: appointment._id,
    title: 'Appointment Booked',
    message: `Token #${tokenNumber} booked with Dr. ${doctor.name} for ${date} at ${slotTime}.`,
    type: 'APPOINTMENT_CONFIRMED'
  });
  emitNotification(patientId.toString(), notif.toJSON());

  return appointment.toJSON();
}

export async function getMyAppointments(patientId) {
  // Row-level data scoping: patient can ONLY query their own records (FR-B16)
  return Appointment.find({ patientId })
    .populate('doctorId', 'name qualification roomNumber consultationFee avgConsultationTime image')
    .populate('departmentId', 'name color icon')
    .populate('hospitalId', 'name address')
    .sort({ createdAt: -1 });
}

export async function getAppointmentById(id, requester) {
  const appointment = await Appointment.findById(id)
    .populate('doctorId', 'name qualification roomNumber consultationFee avgConsultationTime image phone email')
    .populate('departmentId', 'name color icon')
    .populate('hospitalId', 'name address contact');

  if (!appointment) {
    throw new AppError('Appointment not found.', 404, 'NOT_FOUND');
  }

  // Row-level scoping checks (FR-B16, SECURITY.md §4.2)
  if (requester.role === 'patient') {
    if (appointment.patientId.toString() !== requester.id.toString()) {
      throw new AppError('Forbidden: You cannot access appointments belonging to other patients.', 403, 'FORBIDDEN');
    }
  } else if (requester.role === 'doctor') {
    if (requester.linkedDoctorId && appointment.doctorId._id.toString() !== requester.linkedDoctorId.toString()) {
      throw new AppError('Forbidden: You can only access appointments in your own queue.', 403, 'FORBIDDEN');
    }
  }

  return appointment;
}

export async function cancelAppointment(id, requester) {
  const appointment = await Appointment.findById(id);
  if (!appointment) {
    throw new AppError('Appointment not found.', 404, 'NOT_FOUND');
  }

  // Row-level verification
  if (requester.role === 'patient' && appointment.patientId.toString() !== requester.id.toString()) {
    throw new AppError('Forbidden: You can only cancel your own appointments.', 403, 'FORBIDDEN');
  }

  if (!['WAITING', 'CHECKED_IN'].includes(appointment.status)) {
    throw new AppError(`Cannot cancel appointment with status '${appointment.status}'.`, 400, 'CANNOT_CANCEL');
  }

  const prevStatus = appointment.status;
  appointment.status = 'CANCELLED';
  await appointment.save();

  await QueueEvent.create({
    appointmentId: appointment._id,
    doctorId: appointment.doctorId,
    date: appointment.date,
    eventType: 'CANCELLED',
    previousStatus: prevStatus,
    newStatus: 'CANCELLED',
    actorId: requester.id,
    actorRole: requester.role,
    notes: 'Appointment cancelled by user.'
  });

  const { queue, appointments } = await refreshQueueCounters(appointment.doctorId, appointment.date);
  emitQueueUpdated(appointment.doctorId.toString(), appointment.date, queue.toJSON(), appointments);

  return appointment.toJSON();
}

export async function submitFeedback({ appointmentId, patientId, rating, comment }) {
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
