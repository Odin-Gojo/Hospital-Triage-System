// backend/routes/department.routes.js
import { Router } from 'express';
import * as departmentController from '../controllers/department.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/roleGuard.middleware.js';
import { validateObjectIdParam } from '../middleware/ownership.middleware.js';

const router = Router();

router.get('/', departmentController.getDepartments);
router.get('/:id', validateObjectIdParam('id'), departmentController.getDepartmentById);

router.post('/', requireAuth, requireRole('admin'), departmentController.createDepartment);
router.put('/:id', validateObjectIdParam('id'), requireAuth, requireRole('admin'), departmentController.updateDepartment);

export default router;
