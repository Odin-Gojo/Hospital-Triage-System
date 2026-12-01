// backend/routes/queue.routes.js
import { Router } from 'express';
import * as queueController from '../controllers/queue.controller.js';
import { requireAuth, optionalAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/roleGuard.middleware.js';
import { requireOwnQueue, validateObjectIdParam } from '../middleware/ownership.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';

const router = Router();

// Public / Patient live display & estimate endpoints
router.get(
  '/:doctorId/status',
  validateObjectIdParam('doctorId'),
  optionalAuth,
  queueController.getQueueStatus
);

router.get(
  '/:doctorId/estimate',
  validateObjectIdParam('doctorId'),
  optionalAuth,
  queueController.estimateWait
);

// Staff / Doctor queue snapshot (S-02: requires ownership check for doctor)
router.get(
  '/:doctorId',
  validateObjectIdParam('doctorId'),
  requireAuth,
  requireRole('doctor', 'receptionist', 'admin'),
  requireOwnQueue,
  queueController.getQueue
);

// Doctor active queue mutations (gated strictly to doctor role with own-queue check)
router.post(
  '/:doctorId/next',
  validateObjectIdParam('doctorId'),
  requireAuth,
  requireRole('doctor'),
  requireOwnQueue,
  validateBody([], ['date']),
  queueController.callNext
);

router.post(
  '/:doctorId/start',
  validateObjectIdParam('doctorId'),
  requireAuth,
  requireRole('doctor'),
  requireOwnQueue,
  validateBody(['appointmentId']),
  queueController.startConsultation
);

router.post(
  '/:doctorId/complete',
  validateObjectIdParam('doctorId'),
  requireAuth,
  requireRole('doctor'),
  requireOwnQueue,
  validateBody(['appointmentId'], ['notes']),
  queueController.completeConsultation
);

router.post(
  '/:doctorId/skip',
  validateObjectIdParam('doctorId'),
  requireAuth,
  requireRole('doctor'),
  requireOwnQueue,
  validateBody(['appointmentId']),
  queueController.skip
);

router.post(
  '/:doctorId/recall',
  validateObjectIdParam('doctorId'),
  requireAuth,
  requireRole('doctor'),
  requireOwnQueue,
  validateBody(['appointmentId']),
  queueController.recall
);

router.post(
  '/:doctorId/no-show',
  validateObjectIdParam('doctorId'),
  requireAuth,
  requireRole('doctor'),
  requireOwnQueue,
  validateBody(['appointmentId']),
  queueController.noShow
);

router.post(
  '/:doctorId/pause',
  validateObjectIdParam('doctorId'),
  requireAuth,
  requireRole('doctor'),
  requireOwnQueue,
  validateBody([], ['date', 'reason']),
  queueController.pauseQueue
);

router.post(
  '/:doctorId/resume',
  validateObjectIdParam('doctorId'),
  requireAuth,
  requireRole('doctor'),
  requireOwnQueue,
  validateBody([], ['date']),
  queueController.resumeQueue
);

export default router;
