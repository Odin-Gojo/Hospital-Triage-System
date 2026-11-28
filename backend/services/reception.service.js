// backend/services/reception.service.js
import crypto from 'crypto';
import { User } from '../models/User.js';
import { Doctor } from '../models/Doctor.js';
import { Appointment } from '../models/Appointment.js';
import { AppError } from '../middleware/errorHandler.middleware.js';
import { bookAppointment } from './appointment.service.js';
import { checkInToken, getQueueState, refreshQueueCounters } from './queueEngine.service.js';
import { emitQueueUpdated } from '../socket/queueEvents.js';

function normalizePhone(phone) {
  if (!phone) return '';
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }
  return digits;
}

function escapeRegex(text) {
  return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
}

export async function searchPatients(query) {
  if (!query || typeof query !== 'string') return [];
  const clean = query.trim();

  // S-10: Require at least 2 characters, cap at 50, escape regex metacharacters
  if (clean.length < 2) return [];
  const capped = clean.slice(0, 50);
  const escaped = escapeRegex(capped);

  return User.find({
    role: 'patient',
    $or: [
      { name: { $regex: escaped, $options: 'i' } },
      { phone: { $regex: escaped, $options: 'i' } }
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
  const cleanPhone = normalizePhone(phone);
  const cleanName = (name || '').trim();

  // S-08: Lookup existing patient by normalized phone to prevent duplicate user accounts
  let patient = await User.findOne({
    $or: [{ phone: cleanPhone }, { phone: (phone || '').trim() }],
    role: 'patient'
  });

  if (!patient) {
    // Generate random 32-byte secret hashed with bcrypt (never guessable or shared)
    const randomSecret = crypto.randomBytes(32).toString('hex');
    const passwordHash = await User.hashPassword(randomSecret);
    const randomSuffix = crypto.randomBytes(4).toString('hex');
    const dummyEmail = `walkin_${cleanPhone || 'anon'}_${randomSuffix}@hospital.local`;

    patient = new User({
      name: cleanName,
      phone: cleanPhone || phone.trim(),
      email: dummyEmail,
      age: age ? Number(age) : null,
      gender: gender || null,
      passwordHash,
      role: 'patient',
      status: 'active',
      isWalkIn: true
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
    priority: Boolean(priority),
    type: 'WALK_IN'
  });

  // If receptionist registers walk-in in person, auto check-in immediately
  if (autoCheckIn) {
    const checkedIn = await checkInToken(appointment.id || appointment._id, actorId, 'receptionist');
    const { notes, ...sanitized } = checkedIn;
    return sanitized;
  }

  const { notes, ...sanitized } = appointment;
  return sanitized;
}

export async function searchAndCheckIn({ doctorId, date, tokenNumber, phone, appointmentId, actorId }) {
  let appointment = null;

  if (appointmentId) {
    appointment = await Appointment.findById(appointmentId);
  } else if (doctorId && date && tokenNumber) {
    appointment = await Appointment.findOne({ doctorId, date, tokenNumber: Number(tokenNumber) });
  } else if (phone) {
    const cleanPhone = normalizePhone(phone);
    appointment = await Appointment.findOne({
      $or: [{ patientPhone: cleanPhone }, { patientPhone: phone.trim() }],
      ...(date ? { date } : {}),
      status: 'WAITING'
    });
  }

  if (!appointment) {
    throw new AppError('No waiting appointment found matching the search criteria.', 404, 'NOT_FOUND');
  }

  const result = await checkInToken(appointment._id, actorId, 'receptionist');
  // S-02: Strip notes from receptionist response
  const { notes, ...sanitized } = result;
  return sanitized;
}

export async function setAppointmentPriority(appointmentId, priority, actorId, actorRole) {
  const apt = await Appointment.findByIdAndUpdate(
    appointmentId,
    { $set: { priority: Boolean(priority) } },
    { new: true }
  );

  if (!apt) {
    throw new AppError('Appointment not found.', 404, 'NOT_FOUND');
  }

  const { queue, appointments } = await refreshQueueCounters(apt.doctorId, apt.date);
  await emitQueueUpdated(apt.doctorId.toString(), apt.date, queue.toJSON(), appointments);

  const { notes, ...sanitized } = apt.toJSON();
  return sanitized;
}

export async function getMultiDoctorQueues(date) {
  const doctors = await Doctor.find({ status: 'active' })
    .populate('departmentId', 'name color icon')
    .populate('hospitalId', 'name');

  const result = [];
  for (const doc of doctors) {
    const queueData = await getQueueState(doc._id, date);
    // S-02: Strip clinical notes from reception snapshot
    const sanitizedWaitingTokens = queueData.appointments
      .filter((a) => ['WAITING', 'CHECKED_IN', 'CALLED'].includes(a.status))
      .map(({ notes, ...rest }) => rest);

    result.push({
      doctor: doc.toJSON(),
      queue: queueData.queue,
      currentToken: queueData.currentToken,
      counters: queueData.counters,
      waitingTokens: sanitizedWaitingTokens
    });
  }

  return result;
}
