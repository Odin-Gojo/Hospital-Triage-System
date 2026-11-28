// backend/routes/queue.routes.js
import { Router } from 'express';
import * as queueController from '../controllers/queue.controller.js';
import { requireAuth, optionalAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/roleGuard.middleware.js';

const router = Router();

// Public / Patient live display & estimate endpoints
router.get('/:doctorId/status', optionalAuth, queueController.getQueueStatus);
router.get('/:doctorId/estimate', optionalAuth, queueController.estimateWait);

// Staff / Doctor queue snapshot
router.get(
  '/:doctorId',
  requireAuth,
  requireRole('doctor', 'receptionist', 'admin'),
  queueController.getQueue
);

// Doctor active queue mutations (gated strictly to doctor role)
router.post(
  '/:doctorId/next',
  requireAuth,
  requireRole('doctor'),
  queueController.callNext
);

router.post(
  '/:doctorId/start',
  requireAuth,
  requireRole('doctor'),
  queueController.startConsultation
);

router.post(
  '/:doctorId/complete',
  requireAuth,
  requireRole('doctor'),
  queueController.completeConsultation
);

router.post(
  '/:doctorId/skip',
  requireAuth,
  requireRole('doctor'),
  queueController.skip
);

router.post(
  '/:doctorId/recall',
  requireAuth,
  requireRole('doctor'),
  queueController.recall
);

router.post(
  '/:doctorId/pause',
  requireAuth,
  requireRole('doctor'),
  queueController.pauseQueue
);

router.post(
  '/:doctorId/resume',
  requireAuth,
  requireRole('doctor'),
  queueController.resumeQueue
);

export default router;
