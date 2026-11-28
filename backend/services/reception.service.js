// backend/services/reception.service.js
import { User } from '../models/User.js';
import { Doctor } from '../models/Doctor.js';
import { Appointment } from '../models/Appointment.js';
import { Queue } from '../models/Queue.js';
import { AppError } from '../middleware/errorHandler.middleware.js';
import { bookAppointment } from './appointment.service.js';
import { checkInToken, getQueueState } from './queueEngine.service.js';

export async function searchPatients(query) {
  if (!query || query.trim().length === 0) return [];
  const clean = query.trim();

  return User.find({
    role: 'patient',
    $or: [
      { name: { $regex: clean, $options: 'i' } },
      { phone: { $regex: clean, $options: 'i' } }
    ]
  }).limit(10);
}

export async function registerWalkIn({
  name,
  phone,
  age = null,
  gender = null,
  doctorId,
  date,
  slotTime = '09:00 AM',
  priority = false,
  autoCheckIn = true,
  actorId
}) {
  const cleanPhone = (phone || '').trim();
  const cleanName = (name || '').trim();

  // Find or create patient record
  let patient = await User.findOne({ phone: cleanPhone, role: 'patient' });

  if (!patient) {
    const dummyEmail = `walkin_${cleanPhone}_${Date.now()}@hospital.local`;
    const defaultHash = await User.hashPassword('WalkInSecure123');

    patient = new User({
      name: cleanName,
      phone: cleanPhone,
      email: dummyEmail,
      age: age ? Number(age) : null,
      gender: gender || null,
      passwordHash: defaultHash,
      role: 'patient',
      status: 'active'
    });
    await patient.save();
  }

  // Book token (joins the SAME queue as online bookings per FR-F17 / PRD §3)
  const appointment = await bookAppointment({
    patientId: patient._id,
    patientName: patient.name,
    patientPhone: patient.phone,
    doctorId,
    date,
    slotTime,
    priority,
    type: 'WALK_IN'
  });

  // If receptionist registers walk-in in person, auto check-in
  if (autoCheckIn) {
    return checkInToken(appointment.id || appointment._id, actorId, 'receptionist');
  }

  return appointment;
}

export async function searchAndCheckIn({ doctorId, date, tokenNumber, phone, appointmentId, actorId }) {
  let appointment = null;

  if (appointmentId) {
    appointment = await Appointment.findById(appointmentId);
  } else if (doctorId && date && tokenNumber) {
    appointment = await Appointment.findOne({ doctorId, date, tokenNumber: Number(tokenNumber) });
  } else if (phone) {
    appointment = await Appointment.findOne({
      patientPhone: phone.trim(),
      date,
      status: 'WAITING'
    });
  }

  if (!appointment) {
    throw new AppError('No waiting appointment found matching the search criteria.', 404, 'NOT_FOUND');
  }

  return checkInToken(appointment._id, actorId, 'receptionist');
}

export async function getMultiDoctorQueues(date) {
  const doctors = await Doctor.find({ status: 'active' })
    .populate('departmentId', 'name color icon')
    .populate('hospitalId', 'name');

  const result = [];
  for (const doc of doctors) {
    const queueData = await getQueueState(doc._id, date);
    result.push({
      doctor: doc.toJSON(),
      queue: queueData.queue,
      currentToken: queueData.currentToken,
      counters: queueData.counters,
      waitingTokens: queueData.appointments.filter((a) => ['WAITING', 'CHECKED_IN', 'CALLED'].includes(a.status))
    });
  }

  return result;
}
