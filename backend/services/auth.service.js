// backend/services/auth.service.js
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { Doctor } from '../models/Doctor.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.middleware.js';
import { logAudit } from './audit.service.js';

export function signToken(user) {
  // D3 & S-07: Payload = userId, role, linkedDoctorId (no email, no duplicate id claim)
  const payload = {
    userId: user._id.toString(),
    role: user.role,
    linkedDoctorId: user.linkedDoctorId ? user.linkedDoctorId.toString() : null
  };

  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN
  });
}

export async function registerPatient({ name, email, phone, password }) {
  if (!password || password.length < 8) {
    throw new AppError('Password must be at least 8 characters long.', 400, 'PASSWORD_TOO_SHORT');
  }

  const normalizedEmail = (email || '').trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('An account with this email address already exists.', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await User.hashPassword(password);

  // Self-registration is strictly restricted to patient role (FR-B5, SECURITY.md §2)
  const user = new User({
    name: name.trim(),
    email: normalizedEmail,
    phone: phone.trim(),
    passwordHash,
    role: 'patient',
    status: 'active',
    isWalkIn: false
  });

  await user.save();
  const token = signToken(user);

  return {
    user: user.toJSON(),
    token
  };
}

export async function loginUser({ email, password }) {
  const normalizedEmail = (email || '').trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  // Deactivated users or walk-in accounts cannot log in directly (S-07 / S-08)
  if (!user || user.status !== 'active' || user.isWalkIn) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const token = signToken(user);

  return {
    user: user.toJSON(),
    token
  };
}

export async function createStaffAccount({
  name,
  email,
  phone,
  password,
  role,
  linkedDoctorId = null,
  actorId,
  ipAddress = ''
}) {
  if (!['doctor', 'receptionist', 'admin'].includes(role)) {
    throw new AppError('Invalid staff role specified.', 400, 'INVALID_ROLE');
  }

  if (role === 'doctor') {
    if (!linkedDoctorId) {
      throw new AppError('Doctor staff account must have a linkedDoctorId specified.', 400, 'MISSING_DOCTOR_LINK');
    }
    const docExists = await Doctor.findById(linkedDoctorId);
    if (!docExists) {
      throw new AppError('Linked doctor record does not exist.', 400, 'INVALID_DOCTOR_LINK');
    }
  }

  if (!password || password.length < 8) {
    throw new AppError('Password must be at least 8 characters long.', 400, 'PASSWORD_TOO_SHORT');
  }

  const normalizedEmail = (email || '').trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('An account with this email address already exists.', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await User.hashPassword(password);

  const staffUser = new User({
    name: name.trim(),
    email: normalizedEmail,
    phone: phone.trim(),
    passwordHash,
    role,
    linkedDoctorId: role === 'doctor' ? linkedDoctorId : null,
    status: 'active',
    isWalkIn: false
  });

  await staffUser.save();

  await logAudit({
    actorId,
    actorRole: 'admin',
    action: 'CREATE_STAFF_ACCOUNT',
    targetType: 'User',
    targetId: staffUser._id,
    details: { email: staffUser.email, role: staffUser.role },
    ipAddress
  });

  return staffUser.toJSON();
}

export async function getUserById(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }
  return user.toJSON();
}
