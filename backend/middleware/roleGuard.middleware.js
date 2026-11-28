// backend/middleware/roleGuard.middleware.js
import { errorEnvelope } from './errorHandler.middleware.js';

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(401).json(errorEnvelope('UNAUTHORIZED', 'Authentication required'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json(
        errorEnvelope(
          'FORBIDDEN',
          `Access forbidden: requires one of the following roles: [${allowedRoles.join(', ')}]`
        )
      );
    }

    next();
  };
}
