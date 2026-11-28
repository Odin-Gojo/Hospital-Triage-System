// backend/services/doctor.service.js
import { Doctor } from '../models/Doctor.js';
import { DoctorSchedule } from '../models/DoctorSchedule.js';
import { AppError } from '../middleware/errorHandler.middleware.js';
import { logAudit } from './audit.service.js';

function escapeRegex(text) {
  return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
}

function normalizeDoctor(doc) {
  if (!doc) return null;
  const d = doc.toJSON ? doc.toJSON() : doc;
  const dep = d.departmentId && typeof d.departmentId === 'object' ? d.departmentId : null;
  const hosp = d.hospitalId && typeof d.hospitalId === 'object' ? d.hospitalId : null;
  const depId = (dep?._id || dep?.id || d.departmentId)?.toString();
  const hospId = (hosp?._id || hosp?.id || d.hospitalId)?.toString();

  return {
    id: d.id || d._id?.toString(),
    userId: d.userId ? d.userId.toString() : null,
    name: d.name,
    email: d.email,
    phone: d.phone,
    hospitalId: hospId,
    departmentId: depId,
    qualification: d.qualification || 'MBBS, MD',
    experience: d.experience || '8+ years',
    consultationFee: Number(d.consultationFee ?? 50),
    roomNumber: d.roomNumber || '101',
    avgConsultMinutes: d.avgConsultationTime || 15,
    avgConsultationTime: d.avgConsultationTime || 15,
    rating: Number(d.rating ?? 4.8),
    status: d.status,
    image: d.image || '',
    avatar: d.image || '',
    department: dep
      ? {
          id: dep.id || dep._id?.toString(),
          name: dep.name,
          color: dep.color,
          icon: dep.icon,
          description: dep.description
        }
      : null,
    hospital: hosp
      ? {
          id: hosp.id || hosp._id?.toString(),
          name: hosp.name,
          address: hosp.address,
          contact: hosp.contact,
          emergencyContact: hosp.emergencyContact
        }
      : null
  };
}

export async function getDoctors(filter = {}) {
  const query = { status: { $ne: 'inactive' } };
  if (filter.departmentId) query.departmentId = filter.departmentId;
  if (filter.hospitalId) query.hospitalId = filter.hospitalId;
  if (filter.search) {
    const escaped = escapeRegex(filter.search.trim());
    query.$or = [
      { name: { $regex: escaped, $options: 'i' } },
      { qualification: { $regex: escaped, $options: 'i' } }
    ];
  }

  const doctors = await Doctor.find(query)
    .populate('departmentId')
    .populate('hospitalId')
    .sort({ name: 1 });

  return doctors.map(normalizeDoctor);
}

export async function getDoctorById(id) {
  const doc = await Doctor.findById(id)
    .populate('departmentId')
    .populate('hospitalId');
  if (!doc) throw new AppError('Doctor not found.', 404, 'NOT_FOUND');

  const schedules = await DoctorSchedule.find({ doctorId: id, isAvailable: true }).sort({ dayOfWeek: 1 });

  return {
    ...normalizeDoctor(doc),
    schedules: schedules.map((s) => (s.toJSON ? s.toJSON() : s))
  };
}

export async function createDoctor(data, actorId, ipAddress = '') {
  const created = await Doctor.create({
    departmentId: data.departmentId,
    hospitalId: data.hospitalId,
    name: data.name,
    email: data.email || '',
    phone: data.phone || '',
    qualification: data.qualification || 'MBBS, MD',
    experience: data.experience || '8+ years',
    consultationFee: data.consultationFee ?? 50,
    roomNumber: data.roomNumber || '101',
    avgConsultationTime: data.avgConsultMinutes || data.avgConsultationTime || 15,
    rating: data.rating ?? 4.8,
    image: data.image || data.avatar || '',
    status: data.status || 'active'
  });
  await created.populate('departmentId');
  await created.populate('hospitalId');
  const doctor = normalizeDoctor(created);

  await logAudit({
    actorId,
    actorRole: 'admin',
    action: 'CREATE_DOCTOR',
    targetType: 'Doctor',
    targetId: doctor.id,
    details: { name: doctor.name, departmentId: doctor.departmentId },
    ipAddress
  });
  return doctor;
}

export async function updateDoctor(id, data, actorId, ipAddress = '') {
  const updateData = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.email !== undefined) updateData.email = data.email;
  if (data.phone !== undefined) updateData.phone = data.phone;
  if (data.qualification !== undefined) updateData.qualification = data.qualification;
  if (data.experience !== undefined) updateData.experience = data.experience;
  if (data.consultationFee !== undefined) updateData.consultationFee = data.consultationFee;
  if (data.roomNumber !== undefined) updateData.roomNumber = data.roomNumber;
  if (data.avgConsultMinutes !== undefined) updateData.avgConsultationTime = data.avgConsultMinutes;
  if (data.avgConsultationTime !== undefined) updateData.avgConsultationTime = data.avgConsultationTime;
  if (data.rating !== undefined) updateData.rating = data.rating;
  if (data.image !== undefined) updateData.image = data.image;
  if (data.avatar !== undefined) updateData.image = data.avatar;
  if (data.status !== undefined) updateData.status = data.status;

  const doc = await Doctor.findByIdAndUpdate(id, updateData, { new: true, runValidators: true })
    .populate('departmentId')
    .populate('hospitalId');
  if (!doc) throw new AppError('Doctor not found.', 404, 'NOT_FOUND');

  const doctor = normalizeDoctor(doc);
  await logAudit({
    actorId,
    actorRole: 'admin',
    action: 'UPDATE_DOCTOR',
    targetType: 'Doctor',
    targetId: doctor.id,
    details: data,
    ipAddress
  });
  return doctor;
}

export async function getDoctorSchedule(doctorId) {
  const schedules = await DoctorSchedule.find({ doctorId }).sort({ dayOfWeek: 1 });
  return schedules.map((s) => (s.toJSON ? s.toJSON() : s));
}

export async function updateDoctorSchedule(doctorId, schedules = [], actorId, ipAddress = '') {
  const doctor = await Doctor.findById(doctorId);
  if (!doctor) throw new AppError('Doctor not found.', 404, 'NOT_FOUND');

  // Validate schedules before modifying
  const scheduleDocs = schedules.map((schedule) => ({
    doctorId,
    dayOfWeek: schedule.dayOfWeek ?? 1,
    startTime: schedule.startTime || '09:00 AM',
    endTime: schedule.endTime || '01:00 PM',
    slotDurationMinutes: schedule.slotIntervalMinutes || schedule.slotDurationMinutes || 15,
    slotIntervalMinutes: schedule.slotIntervalMinutes || schedule.slotDurationMinutes || 15,
    maxTokens: schedule.maxTokensPerDay || schedule.maxTokens || 40,
    maxTokensPerDay: schedule.maxTokensPerDay || schedule.maxTokens || 40,
    isAvailable: schedule.isAvailable !== undefined ? schedule.isAvailable : true
  }));

  // Replace schedules cleanly
  await DoctorSchedule.deleteMany({ doctorId });
  const created = scheduleDocs.length > 0 ? await DoctorSchedule.insertMany(scheduleDocs) : [];

  await logAudit({
    actorId,
    actorRole: 'admin',
    action: 'UPDATE_DOCTOR_SCHEDULE',
    targetType: 'DoctorSchedule',
    targetId: doctorId.toString(),
    details: { count: created.length },
    ipAddress
  });
  return created.map((s) => (s.toJSON ? s.toJSON() : s));
}
