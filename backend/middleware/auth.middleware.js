// backend/middleware/auth.middleware.js
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { errorEnvelope } from './errorHandler.middleware.js';

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json(errorEnvelope('UNAUTHORIZED', 'Authentication token required'));
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    req.user = {
      id: decoded.userId || decoded.id,
      userId: decoded.userId || decoded.id,
      role: decoded.role,
      linkedDoctorId: decoded.linkedDoctorId || null,
      email: decoded.email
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
export function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET);
      req.user = {
        id: decoded.userId || decoded.id,
        userId: decoded.userId || decoded.id,
        role: decoded.role,
        linkedDoctorId: decoded.linkedDoctorId || null
      };
    } catch {
      // Ignored for optional
    }
  }
  next();
}
