// backend/routes/appointment.routes.js
import { Router } from 'express';
import * as appointmentController from '../controllers/appointment.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/roleGuard.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';

const router = Router();

router.post(
  '/',
  requireAuth,
  requireRole('patient'),
  validateBody(['doctorId', 'date'], ['slotTime', 'priority', 'patientName', 'patientPhone', 'type']),
  appointmentController.book
);

router.get('/my', requireAuth, requireRole('patient'), appointmentController.getMyAppointments);

router.get('/:id', requireAuth, appointmentController.getAppointmentById);

router.put('/:id/cancel', requireAuth, appointmentController.cancel);

router.post(
  '/:id/feedback',
  requireAuth,
  requireRole('patient'),
  validateBody(['rating'], ['comment']),
  appointmentController.submitFeedback
);

export default router;
