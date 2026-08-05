import { Router } from 'express';
import { PERMISSIONS } from '../constants/permissions';
import * as departmentController from '../controllers/department.controller';
import { authenticate } from '../middleware/authenticate';
import { requirePermission } from '../middleware/authorize';
import { validateRequest } from '../middleware/validateRequest';
import {
  createDepartmentValidator,
  departmentIdValidator,
  updateDepartmentValidator,
} from '../validators/department.validator';

const router = Router();

router.use(authenticate);

router.get('/', requirePermission(PERMISSIONS.DEPARTMENTS_VIEW), departmentController.list);
router.get(
  '/:id',
  departmentIdValidator,
  validateRequest,
  requirePermission(PERMISSIONS.DEPARTMENTS_VIEW),
  departmentController.getOne,
);
router.post(
  '/',
  requirePermission(PERMISSIONS.DEPARTMENTS_MANAGE),
  createDepartmentValidator,
  validateRequest,
  departmentController.create,
);
router.patch(
  '/:id',
  requirePermission(PERMISSIONS.DEPARTMENTS_MANAGE),
  updateDepartmentValidator,
  validateRequest,
  departmentController.update,
);
router.delete(
  '/:id',
  requirePermission(PERMISSIONS.DEPARTMENTS_MANAGE),
  departmentIdValidator,
  validateRequest,
  departmentController.remove,
);

export default router;
