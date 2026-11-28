// backend/routes/notification.routes.js
import { Router } from 'express';
import * as notificationController from '../controllers/notification.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validateObjectIdParam } from '../middleware/ownership.middleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', notificationController.getNotifications);
router.put('/:id/read', validateObjectIdParam('id'), notificationController.markRead);
router.put('/read-all', notificationController.markAllRead);

export default router;
