// backend/services/hospital.service.js
import { Hospital } from '../models/Hospital.js';
import { Department } from '../models/Department.js';
import { AppError } from '../middleware/errorHandler.middleware.js';
import { logAudit } from './audit.service.js';

function normalizeHospital(doc) {
  if (!doc) return null;
  const h = doc.toJSON ? doc.toJSON() : doc;
  return {
    id: h.id || h._id?.toString(),
    name: h.name,
    address: h.address,
    contact: h.contact,
    emergencyContact: h.emergencyContact || '',
    status: h.status,
    rating: Number(h.rating ?? 4.8),
    image: h.image || ''
  };
}

function normalizeDepartment(doc) {
  if (!doc) return null;
  const d = doc.toJSON ? doc.toJSON() : doc;
  const hosp = d.hospitalId && typeof d.hospitalId === 'object' ? d.hospitalId : null;
  const hospId = (hosp?._id || hosp?.id || d.hospitalId)?.toString();

  return {
    id: d.id || d._id?.toString(),
    hospitalId: hospId,
    name: d.name,
    description: d.description || '',
    icon: d.icon || 'Stethoscope',
    color: d.color || 'teal',
    status: d.status,
    hospital: hosp
      ? {
          id: hosp.id || hosp._id?.toString(),
          name: hosp.name,
          address: hosp.address
        }
      : null
  };
}

export async function getHospitals() {
  const hospitals = await Hospital.find({ status: 'active' }).sort({ name: 1 });
  return hospitals.map(normalizeHospital);
}

export async function getHospitalById(id) {
  const hospital = await Hospital.findById(id);
  if (!hospital) throw new AppError('Hospital not found.', 404, 'NOT_FOUND');
  return normalizeHospital(hospital);
}

export async function createHospital(data, actorId, ipAddress = '') {
  const hospital = await Hospital.create({
    name: data.name,
    address: data.address || '',
    contact: data.contact || '',
    emergencyContact: data.emergencyContact || '',
    status: data.status || 'active',
    rating: data.rating ?? 4.8,
    image: data.image || ''
  });
  const normalized = normalizeHospital(hospital);
  await logAudit({
    actorId,
    actorRole: 'admin',
    action: 'CREATE_HOSPITAL',
    targetType: 'Hospital',
    targetId: normalized.id,
    details: { name: normalized.name },
    ipAddress
  });
  return normalized;
}

export async function updateHospital(id, data, actorId, ipAddress = '') {
  const hospital = await Hospital.findByIdAndUpdate(
    id,
    {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.address !== undefined && { address: data.address }),
      ...(data.contact !== undefined && { contact: data.contact }),
      ...(data.emergencyContact !== undefined && { emergencyContact: data.emergencyContact }),
      ...(data.status !== undefined && { status: data.status }),
      ...(data.rating !== undefined && { rating: data.rating }),
      ...(data.image !== undefined && { image: data.image })
    },
    { new: true, runValidators: true }
  );
  if (!hospital) throw new AppError('Hospital not found.', 404, 'NOT_FOUND');
  const normalized = normalizeHospital(hospital);
  await logAudit({
    actorId,
    actorRole: 'admin',
    action: 'UPDATE_HOSPITAL',
    targetType: 'Hospital',
    targetId: normalized.id,
    details: data,
    ipAddress
  });
  return normalized;
}

export async function getDepartments(hospitalId = null) {
  const query = { status: 'active' };
  if (hospitalId) {
    query.hospitalId = hospitalId;
  }
  const departments = await Department.find(query).populate('hospitalId').sort({ name: 1 });
  return departments.map(normalizeDepartment);
}

export async function getDepartmentById(id) {
  const dept = await Department.findById(id).populate('hospitalId');
  if (!dept) throw new AppError('Department not found.', 404, 'NOT_FOUND');
  return normalizeDepartment(dept);
}

export async function createDepartment(data, actorId, ipAddress = '') {
  const dept = await Department.create({
    hospitalId: data.hospitalId,
    name: data.name,
    description: data.description || '',
    icon: data.icon || 'Stethoscope',
    color: data.color || 'teal',
    status: data.status || 'active'
  });
  await dept.populate('hospitalId');
  const normalized = normalizeDepartment(dept);
  await logAudit({
    actorId,
    actorRole: 'admin',
    action: 'CREATE_DEPARTMENT',
    targetType: 'Department',
    targetId: normalized.id,
    details: { name: normalized.name, hospitalId: normalized.hospitalId },
    ipAddress
  });
  return normalized;
}

export async function updateDepartment(id, data, actorId, ipAddress = '') {
  const dept = await Department.findByIdAndUpdate(
    id,
    {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.icon !== undefined && { icon: data.icon }),
      ...(data.color !== undefined && { color: data.color }),
      ...(data.status !== undefined && { status: data.status })
    },
    { new: true, runValidators: true }
  ).populate('hospitalId');
  if (!dept) throw new AppError('Department not found.', 404, 'NOT_FOUND');
  const normalized = normalizeDepartment(dept);
  await logAudit({
    actorId,
    actorRole: 'admin',
    action: 'UPDATE_DEPARTMENT',
    targetType: 'Department',
    targetId: normalized.id,
    details: data,
    ipAddress
  });
  return normalized;
}
