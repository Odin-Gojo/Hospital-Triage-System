// backend/services/doctor.service.js
import { pool } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.middleware.js';
import { logAudit } from './audit.service.js';

function normalizeDoctor(row) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    hospitalId: row.hospital_id,
    departmentId: row.department_id,
    qualification: row.qualification,
    experience: row.experience,
    consultationFee: Number(row.consultation_fee),
    roomNumber: row.room_number,
    avgConsultMinutes: row.avg_consultation_time,
    avgConsultationTime: row.avg_consultation_time,
    rating: Number(row.rating),
    status: row.status,
    image: row.image,
    avatar: row.image,
    department: row.department_name
      ? { id: row.department_id, name: row.department_name, color: row.department_color, icon: row.department_icon, description: row.department_description }
      : null,
    hospital: row.hospital_name
      ? { id: row.hospital_id, name: row.hospital_name, address: row.hospital_address, contact: row.hospital_contact, emergencyContact: row.hospital_emergency_contact }
      : null
  };
}

export async function getDoctors(filter = {}) {
  if (!pool) throw new AppError('Database is not configured.', 503, 'DATABASE_UNAVAILABLE');
  const params = [];
  const conditions = [`d.status != 'inactive'`];
  if (filter.departmentId) {
    params.push(filter.departmentId);
    conditions.push(`d.department_id = $${params.length}::uuid`);
  }
  if (filter.hospitalId) {
    params.push(filter.hospitalId);
    conditions.push(`d.hospital_id = $${params.length}::uuid`);
  }
  if (filter.search) {
    params.push(`%${filter.search}%`);
    conditions.push(`(d.name ILIKE $${params.length} OR d.qualification ILIKE $${params.length})`);
  }
  const result = await pool.query(
    `SELECT d.*, dep.name AS department_name, dep.color AS department_color, dep.icon AS department_icon,
            h.name AS hospital_name, h.address AS hospital_address
     FROM doctors d
     JOIN departments dep ON dep.id = d.department_id
     JOIN hospitals h ON h.id = d.hospital_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY d.name`,
    params
  );
  return result.rows.map(normalizeDoctor);
}

export async function getDoctorById(id) {
  if (!pool) throw new AppError('Database is not configured.', 503, 'DATABASE_UNAVAILABLE');
  const doctorResult = await pool.query(
    `SELECT d.*, dep.name AS department_name, dep.description AS department_description,
            dep.color AS department_color, dep.icon AS department_icon,
            h.name AS hospital_name, h.address AS hospital_address,
            h.contact AS hospital_contact, h.emergency_contact AS hospital_emergency_contact
     FROM doctors d
     JOIN departments dep ON dep.id = d.department_id
     JOIN hospitals h ON h.id = d.hospital_id
     WHERE d.id = $1::uuid`,
    [id]
  );
  if (!doctorResult.rows[0]) throw new AppError('Doctor not found.', 404, 'NOT_FOUND');
  const schedules = await pool.query(
    `SELECT * FROM doctor_schedules WHERE doctor_id = $1::uuid AND is_available = TRUE ORDER BY day_of_week`,
    [id]
  );
  return { ...normalizeDoctor(doctorResult.rows[0]), schedules: schedules.rows };
}

export async function createDoctor(data, actorId, ipAddress = '') {
  const result = await pool.query(
    `INSERT INTO doctors (department_id, hospital_id, name, email, phone, qualification, experience,
                          consultation_fee, room_number, avg_consultation_time, rating, image, status)
     VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     RETURNING *`,
    [data.departmentId, data.hospitalId, data.name, data.email || '', data.phone || '',
     data.qualification || 'MBBS, MD', data.experience || '8+ years',
     data.consultationFee ?? 50, data.roomNumber || '101', data.avgConsultMinutes || 15,
     data.rating ?? 4.8, data.image || data.avatar || '', data.status || 'active']
  );
  const doctor = normalizeDoctor(result.rows[0]);
  await logAudit({ actorId, actorRole: 'admin', action: 'CREATE_DOCTOR', targetType: 'Doctor',
    targetId: doctor.id, details: { name: doctor.name, departmentId: doctor.departmentId }, ipAddress });
  return doctor;
}

export async function updateDoctor(id, data, actorId, ipAddress = '') {
  const fields = [
    ['name', data.name, 'text'], ['email', data.email, 'text'], ['phone', data.phone, 'text'],
    ['qualification', data.qualification, 'text'], ['experience', data.experience, 'text'],
    ['consultation_fee', data.consultationFee, 'numeric'], ['room_number', data.roomNumber, 'text'],
    ['avg_consultation_time', data.avgConsultMinutes, 'int'], ['rating', data.rating, 'numeric'],
    ['image', data.image || data.avatar, 'text'], ['status', data.status, 'text']
  ].filter(([, value]) => value !== undefined);
  if (!fields.length) return getDoctorById(id);
  const set = fields.map(([, ,], i) => `${fields[i][0]} = $${i + 1}`).join(', ');
  const values = fields.map(([, value]) => value);
  values.push(id);
  const result = await pool.query(`UPDATE doctors SET ${set}, updated_at = NOW() WHERE id = $${values.length}::uuid RETURNING *`, values);
  if (!result.rows[0]) throw new AppError('Doctor not found.', 404, 'NOT_FOUND');
  const doctor = normalizeDoctor(result.rows[0]);
  await logAudit({ actorId, actorRole: 'admin', action: 'UPDATE_DOCTOR', targetType: 'Doctor',
    targetId: doctor.id, details: data, ipAddress });
  return doctor;
}

export async function getDoctorSchedule(doctorId) {
  const result = await pool.query(
    `SELECT * FROM doctor_schedules WHERE doctor_id = $1::uuid ORDER BY day_of_week`,
    [doctorId]
  );
  return result.rows;
}

export async function updateDoctorSchedule(doctorId, schedules = [], actorId, ipAddress = '') {
  const doctor = await pool.query('SELECT id FROM doctors WHERE id = $1::uuid', [doctorId]);
  if (!doctor.rows[0]) throw new AppError('Doctor not found.', 404, 'NOT_FOUND');
  await pool.query('DELETE FROM doctor_schedules WHERE doctor_id = $1::uuid', [doctorId]);
  const created = [];
  for (const schedule of schedules) {
    const result = await pool.query(
      `INSERT INTO doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_interval_minutes, max_tokens_per_day, is_available)
       VALUES ($1::uuid, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [doctorId, schedule.dayOfWeek ?? 1, schedule.startTime || '', schedule.endTime || '',
       schedule.slotIntervalMinutes ?? 15, schedule.maxTokensPerDay ?? 40, schedule.isAvailable ?? true]
    );
    created.push(result.rows[0]);
  }
  await logAudit({ actorId, actorRole: 'admin', action: 'UPDATE_DOCTOR_SCHEDULE',
    targetType: 'DoctorSchedule', targetId: doctorId, details: { count: created.length }, ipAddress });
  return created;
}
