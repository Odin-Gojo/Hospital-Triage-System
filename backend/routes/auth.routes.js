// backend/routes/auth.routes.js
import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/roleGuard.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { authRateLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.post(
  '/register',
  authRateLimiter,
  validateBody(['name', 'email', 'phone', 'password'], ['age', 'gender']),
  authController.register
);

router.post(
  '/login',
  authRateLimiter,
  validateBody(['email', 'password'], ['role']),
  authController.login
);

router.post('/logout', authController.logout);

router.get('/me', requireAuth, authController.getProfile);

router.post(
  '/staff',
  requireAuth,
  requireRole('admin'),
  validateBody(['name', 'email', 'phone', 'password', 'role'], ['linkedDoctorId']),
  authController.createStaff
);

export default router;
