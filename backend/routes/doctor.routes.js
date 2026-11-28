// backend/routes/doctor.routes.js
import { Router } from 'express';
import * as doctorController from '../controllers/doctor.controller.js';
import * as scheduleController from '../controllers/schedule.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/roleGuard.middleware.js';

const router = Router();

router.get('/', doctorController.getDoctors);
router.get('/:id', doctorController.getDoctorById);

router.post('/', requireAuth, requireRole('admin'), doctorController.createDoctor);
router.put('/:id', requireAuth, requireRole('admin'), doctorController.updateDoctor);

// Schedule subroutes
router.get('/:id/schedule', scheduleController.getSchedule);
router.put('/:id/schedule', requireAuth, requireRole('doctor', 'admin'), scheduleController.updateSchedule);

export default router;
