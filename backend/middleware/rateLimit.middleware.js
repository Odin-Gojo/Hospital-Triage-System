// backend/middleware/rateLimit.middleware.js
import rateLimit from 'express-rate-limit';
import { errorEnvelope } from './errorHandler.middleware.js';

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per 15 min per IP (SECURITY.md §11 / S-07)
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json(
      errorEnvelope(
        'TOO_MANY_REQUESTS',
        'Too many authentication attempts. Please try again after 15 minutes.'
      )
    );
  }
});

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json(
      errorEnvelope(
        'TOO_MANY_REQUESTS',
        'Too many requests from this IP. Please slow down.'
      )
    );
  }
});
