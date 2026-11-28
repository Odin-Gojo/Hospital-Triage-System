import { pool } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.middleware.js';
import { logAudit } from './audit.service.js';

function normalizeHospital(row) {
  return {
    id: row.id,
    name: row.name,
    address: row.address,
    contact: row.contact,
    emergencyContact: row.emergency_contact,
    status: row.status,
    rating: Number(row.rating),
    image: row.image
  };
}

function normalizeDepartment(row) {
  return {
    id: row.id,
    hospitalId: row.hospital_id,
    name: row.name,
    description: row.description,
    icon: row.icon,
    color: row.color,
    status: row.status,
    hospital: row.hospital_name
      ? { id: row.hospital_id, name: row.hospital_name, address: row.hospital_address }
      : null
  };
}

export async function getHospitals() {
  const result = await pool.query(`SELECT * FROM hospitals WHERE status = 'active' ORDER BY name`);
  return result.rows.map(normalizeHospital);
}

export async function getHospitalById(id) {
  const result = await pool.query(`SELECT * FROM hospitals WHERE id = $1::uuid`, [id]);
  if (!result.rows[0]) throw new AppError('Hospital not found.', 404, 'NOT_FOUND');
  return normalizeHospital(result.rows[0]);
}

export async function createHospital(data, actorId, ipAddress = '') {
  const result = await pool.query(
    `INSERT INTO hospitals (name, address, contact, emergency_contact, status, rating, image)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [data.name, data.address || '', data.contact || '', data.emergencyContact || '',
     data.status || 'active', data.rating ?? 4.8, data.image || '']
  );
  const hospital = normalizeHospital(result.rows[0]);
  await logAudit({ actorId, actorRole: 'admin', action: 'CREATE_HOSPITAL',
    targetType: 'Hospital', targetId: hospital.id, details: { name: hospital.name }, ipAddress });
  return hospital;
}

export async function updateHospital(id, data, actorId, ipAddress = '') {
  const result = await pool.query(
    `UPDATE hospitals SET name = COALESCE($1,name), address = COALESCE($2,address),
                          contact = COALESCE($3,contact), emergency_contact = COALESCE($4,emergency_contact),
                          status = COALESCE($5,status), rating = COALESCE($6,rating),
                          image = COALESCE($7,image), updated_at = NOW()
     WHERE id = $8::uuid RETURNING *`,
    [data.name, data.address, data.contact, data.emergencyContact, data.status, data.rating, data.image, id]
  );
  if (!result.rows[0]) throw new AppError('Hospital not found.', 404, 'NOT_FOUND');
  const hospital = normalizeHospital(result.rows[0]);
  await logAudit({ actorId, actorRole: 'admin', action: 'UPDATE_HOSPITAL',
    targetType: 'Hospital', targetId: hospital.id, details: data, ipAddress });
  return hospital;
}

export async function getDepartments(hospitalId = null) {
  const params = [];
  let query = `SELECT d.*, h.name AS hospital_name, h.address AS hospital_address
               FROM departments d JOIN hospitals h ON h.id = d.hospital_id
               WHERE d.status = 'active'`;
  if (hospitalId) {
    params.push(hospitalId);
    query += ` AND d.hospital_id = $1::uuid`;
  }
  query += ' ORDER BY d.name';
  const result = await pool.query(query, params);
  return result.rows.map(normalizeDepartment);
}

export async function getDepartmentById(id) {
  const result = await pool.query(
    `SELECT d.*, h.name AS hospital_name, h.address AS hospital_address
     FROM departments d JOIN hospitals h ON h.id = d.hospital_id WHERE d.id = $1::uuid`,
    [id]
  );
  if (!result.rows[0]) throw new AppError('Department not found.', 404, 'NOT_FOUND');
  return normalizeDepartment(result.rows[0]);
}

export async function createDepartment(data, actorId, ipAddress = '') {
  const result = await pool.query(
    `INSERT INTO departments (hospital_id, name, description, icon, color, status)
     VALUES ($1::uuid,$2,$3,$4,$5,$6) RETURNING *`,
    [data.hospitalId, data.name, data.description || '', data.icon || 'Stethoscope',
     data.color || 'teal', data.status || 'active']
  );
  const dept = normalizeDepartment(result.rows[0]);
  await logAudit({ actorId, actorRole: 'admin', action: 'CREATE_DEPARTMENT',
    targetType: 'Department', targetId: dept.id,
    details: { name: dept.name, hospitalId: dept.hospitalId }, ipAddress });
  return dept;
}

export async function updateDepartment(id, data, actorId, ipAddress = '') {
  const result = await pool.query(
    `UPDATE departments SET name = COALESCE($1,name), description = COALESCE($2,description),
                            icon = COALESCE($3,icon), color = COALESCE($4,color),
                            status = COALESCE($5,status), updated_at = NOW()
     WHERE id = $6::uuid RETURNING *`,
    [data.name, data.description, data.icon, data.color, data.status, id]
  );
  if (!result.rows[0]) throw new AppError('Department not found.', 404, 'NOT_FOUND');
  const dept = normalizeDepartment(result.rows[0]);
  await logAudit({ actorId, actorRole: 'admin', action: 'UPDATE_DEPARTMENT',
    targetType: 'Department', targetId: dept.id, details: data, ipAddress });
  return dept;
}
