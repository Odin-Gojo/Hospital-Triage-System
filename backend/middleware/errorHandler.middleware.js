// backend/middleware/errorHandler.middleware.js
import { env } from '../config/env.js';

export class AppError extends Error {
  constructor(message, statusCode = 400, code = 'BAD_REQUEST') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export function errorEnvelope(code, message) {
  return {
    success: false,
    error: {
      code,
      message
    }
  };
}

export function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'SERVER_ERROR';
  let message = err.message || 'An unexpected internal server error occurred.';

  // Handle Mongoose Validation Error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    const messages = Object.values(err.errors).map((e) => e.message);
    message = messages.join('. ');
  }

  // Handle MongoDB Duplicate Key Error (E11000)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    if (field === 'email') {
      code = 'EMAIL_EXISTS';
      message = 'An account with this email address already exists.';
    } else if (err.keyPattern?.patientId && err.keyPattern?.doctorId && err.keyPattern?.date) {
      statusCode = 400;
      code = 'DUPLICATE_ACTIVE_TOKEN';
      message = 'You already hold an active token for this doctor today.';
    } else if (err.keyPattern?.doctorId && err.keyPattern?.date && err.keyPattern?.tokenNumber) {
      code = 'TOKEN_COLLISION';
      message = 'A token collision occurred during queue generation. Please retry.';
    } else {
      code = 'DUPLICATE_KEY';
      message = `Duplicate value for ${field}.`;
    }
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    code = 'UNAUTHORIZED';
    message = 'Invalid authentication token.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'SESSION_EXPIRED';
    message = 'Your session has expired. Please log in again.';
  }

  // Handle invalid Mongoose CastError (bad ObjectId)
  if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid ID format for ${err.path}.`;
  }

  if (env.NODE_ENV !== 'production' && statusCode === 500) {
    console.error('[Error Detail]', err);
  }

  return res.status(statusCode).json(errorEnvelope(code, message));
}
