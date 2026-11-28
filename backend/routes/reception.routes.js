// backend/routes/reception.routes.js
import { Router } from 'express';
import * as receptionController from '../controllers/reception.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/roleGuard.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { validateObjectIdParam } from '../middleware/ownership.middleware.js';

const router = Router();

router.use(requireAuth, requireRole('receptionist', 'admin'));

router.post(
  '/walk-in',
  validateBody(
    ['name', 'phone', 'doctorId', 'date'],
    ['age', 'gender', 'slotTime', 'priority', 'autoCheckIn']
  ),
  receptionController.walkIn
);

router.post(
  '/check-in',
  validateBody([], ['appointmentId', 'doctorId', 'date', 'tokenNumber', 'phone']),
  receptionController.checkIn
);

router.put(
  '/appointments/:id/priority',
  validateObjectIdParam('id'),
  validateBody(['priority']),
  receptionController.setPriority
);

router.get('/queues', receptionController.getQueues);
router.get('/search-patients', receptionController.searchPatients);

export default router;
