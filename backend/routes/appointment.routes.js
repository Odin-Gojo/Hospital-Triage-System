// backend/routes/appointment.routes.js
import { Router } from 'express';
import * as appointmentController from '../controllers/appointment.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/roleGuard.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { validateObjectIdParam } from '../middleware/ownership.middleware.js';

const router = Router();

// S-03: Patient may ONLY send doctorId, date, and optional slotTime
router.post(
  '/',
  requireAuth,
  requireRole('patient'),
  validateBody(['doctorId', 'date'], ['slotTime']),
  appointmentController.book
);

router.get('/my', requireAuth, requireRole('patient'), appointmentController.getMyAppointments);

router.get(
  '/:id',
  validateObjectIdParam('id'),
  requireAuth,
  appointmentController.getAppointmentById
);

router.put(
  '/:id/cancel',
  validateObjectIdParam('id'),
  requireAuth,
  appointmentController.cancel
);

router.post(
  '/:id/feedback',
  validateObjectIdParam('id'),
  requireAuth,
  requireRole('patient'),
  validateBody(['rating'], ['comment']),
  appointmentController.submitFeedback
);

export default router;
