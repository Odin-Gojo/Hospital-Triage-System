// backend/middleware/validate.middleware.js
import { errorEnvelope } from './errorHandler.middleware.js';

export function validateBody(requiredFields = [], optionalFields = []) {
  const allowedSet = new Set([...requiredFields, ...optionalFields]);

  return (req, res, next) => {
    const body = req.body || {};

    // Check for missing required fields
    const missing = [];
    for (const field of requiredFields) {
      if (body[field] === undefined || body[field] === null || body[field] === '') {
        missing.push(field);
      }
    }

    if (missing.length > 0) {
      return res.status(400).json(
        errorEnvelope(
          'MISSING_REQUIRED_FIELDS',
          `The following required fields are missing: ${missing.join(', ')}`
        )
      );
    }

    // Check for disallowed unknown fields (FR-B18 / SECURITY.md §6)
    const unknown = Object.keys(body).filter((key) => !allowedSet.has(key));
    if (unknown.length > 0) {
      return res.status(400).json(
        errorEnvelope(
          'UNKNOWN_FIELDS_REJECTED',
          `Unknown fields are not permitted: ${unknown.join(', ')}`
        )
      );
    }

    next();
  };
}
