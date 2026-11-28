// backend/routes/doctor.routes.js
import { Router } from 'express';
import * as doctorController from '../controllers/doctor.controller.js';
import * as scheduleController from '../controllers/schedule.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/roleGuard.middleware.js';
import { requireOwnDoctorSchedule, validateObjectIdParam } from '../middleware/ownership.middleware.js';

const router = Router();

router.get('/', doctorController.getDoctors);
router.get('/:id', validateObjectIdParam('id'), doctorController.getDoctorById);

router.post('/', requireAuth, requireRole('admin'), doctorController.createDoctor);
router.put('/:id', validateObjectIdParam('id'), requireAuth, requireRole('admin'), doctorController.updateDoctor);

// Schedule subroutes (S-02: doctor may only edit their own schedule)
router.get('/:id/schedule', validateObjectIdParam('id'), scheduleController.getSchedule);
router.put(
  '/:id/schedule',
  validateObjectIdParam('id'),
  requireAuth,
  requireRole('doctor', 'admin'),
  requireOwnDoctorSchedule,
  scheduleController.updateSchedule
);

export default router;
