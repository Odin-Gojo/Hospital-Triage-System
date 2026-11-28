// backend/routes/analytics.routes.js
import { Router } from 'express';
import * as analyticsController from '../controllers/analytics.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/roleGuard.middleware.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/overview', analyticsController.getOverview);
router.get('/peak-hours', analyticsController.getPeakHours);
router.get('/doctor-utilization', analyticsController.getDoctorUtilization);
router.get('/trends', analyticsController.getTrends);

export default router;
