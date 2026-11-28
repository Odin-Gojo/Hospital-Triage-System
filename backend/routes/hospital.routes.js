// backend/routes/hospital.routes.js
import { Router } from 'express';
import * as hospitalController from '../controllers/hospital.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/roleGuard.middleware.js';
import { validateObjectIdParam } from '../middleware/ownership.middleware.js';

const router = Router();

router.get('/', hospitalController.getHospitals);
router.get('/:id', validateObjectIdParam('id'), hospitalController.getHospitalById);

router.post('/', requireAuth, requireRole('admin'), hospitalController.createHospital);
router.put('/:id', validateObjectIdParam('id'), requireAuth, requireRole('admin'), hospitalController.updateHospital);

export default router;
