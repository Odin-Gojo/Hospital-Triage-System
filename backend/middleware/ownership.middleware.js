// backend/middleware/ownership.middleware.js
import mongoose from 'mongoose';
import { errorEnvelope } from './errorHandler.middleware.js';

export function requireOwnQueue(req, res, next) {
  if (!req.user) {
    return res.status(401).json(errorEnvelope('UNAUTHORIZED', 'Authentication required'));
  }

  const { role, linkedDoctorId } = req.user;
  const doctorId = req.params.doctorId;

  // A doctor may only operate on their own queue
  if (role === 'doctor') {
    if (!linkedDoctorId || linkedDoctorId.toString() !== doctorId) {
      return res.status(403).json(
        errorEnvelope('FORBIDDEN', 'Forbidden: You may only access or mutate your own queue')
      );
    }
  }

  // Receptionist and Admin pass where the route's requireRole allows them
  next();
}

export function requireOwnDoctorSchedule(req, res, next) {
  if (!req.user) {
    return res.status(401).json(errorEnvelope('UNAUTHORIZED', 'Authentication required'));
  }

  const { role, linkedDoctorId } = req.user;
  const targetDoctorId = req.params.id;

  if (role === 'doctor') {
    if (!linkedDoctorId || linkedDoctorId.toString() !== targetDoctorId) {
      return res.status(403).json(
        errorEnvelope('FORBIDDEN', 'Forbidden: Doctors may only modify their own schedule')
      );
    }
  }
  next();
}

export function validateObjectIdParam(...paramNames) {
  return (req, res, next) => {
    for (const param of paramNames) {
      const val = req.params[param];
      if (val && !mongoose.isValidObjectId(val)) {
        return res.status(400).json(
          errorEnvelope('INVALID_ID', `Invalid ID format for parameter '${param}'`)
        );
      }
    }
    next();
  };
}
