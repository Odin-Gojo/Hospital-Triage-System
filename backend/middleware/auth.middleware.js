// backend/middleware/auth.middleware.js
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { errorEnvelope } from './errorHandler.middleware.js';

export async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json(errorEnvelope('UNAUTHORIZED', 'Authentication token required'));
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const userId = decoded.userId || decoded.id;

    // Load user directly from DB to verify active status and real-time role (S-07)
    const user = await User.findById(userId).select('status role linkedDoctorId');
    if (!user || user.status !== 'active') {
      return res.status(401).json(errorEnvelope('UNAUTHORIZED', 'Account is deactivated or does not exist'));
    }

    req.user = {
      id: user._id.toString(),
      role: user.role,
      linkedDoctorId: user.linkedDoctorId ? user.linkedDoctorId.toString() : null
    };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json(errorEnvelope('SESSION_EXPIRED', 'Your session has expired. Please log in again.'));
    }
    return res.status(401).json(errorEnvelope('UNAUTHORIZED', 'Invalid or expired authentication token'));
  }
}

// Optional auth helper (for public routes that optionally enrich when a token is present, e.g. public display)
export async function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET);
      const userId = decoded.userId || decoded.id;
      const user = await User.findById(userId).select('status role linkedDoctorId');
      if (user && user.status === 'active') {
        req.user = {
          id: user._id.toString(),
          role: user.role,
          linkedDoctorId: user.linkedDoctorId ? user.linkedDoctorId.toString() : null
        };
      }
    } catch {
      // Ignored for optional
    }
  }
  next();
}
