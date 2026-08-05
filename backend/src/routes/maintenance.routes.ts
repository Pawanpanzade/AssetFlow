import { Router } from 'express';
import { PERMISSIONS } from '../constants/permissions';
import * as maintenanceController from '../controllers/maintenance.controller';
import { authenticate } from '../middleware/authenticate';
import { requirePermission } from '../middleware/authorize';
import { validateRequest } from '../middleware/validateRequest';
import {
  approveMaintenanceValidator,
  maintenanceIdValidator,
  requestMaintenanceValidator,
  resolveMaintenanceValidator,
} from '../validators/maintenance.validator';

const router = Router();

router.use(authenticate, requirePermission(PERMISSIONS.MAINTENANCE_VIEW));

router.get('/', maintenanceController.list);
router.post(
  '/',
  requirePermission(PERMISSIONS.MAINTENANCE_REQUEST),
  requestMaintenanceValidator,
  validateRequest,
  maintenanceController.request,
);
router.patch(
  '/:id/decision',
  requirePermission(PERMISSIONS.MAINTENANCE_MANAGE),
  approveMaintenanceValidator,
  validateRequest,
  maintenanceController.approve,
);
router.patch(
  '/:id/in-progress',
  requirePermission(PERMISSIONS.MAINTENANCE_MANAGE),
  maintenanceIdValidator,
  validateRequest,
  maintenanceController.progress,
);
router.patch(
  '/:id/resolve',
  requirePermission(PERMISSIONS.MAINTENANCE_MANAGE),
  resolveMaintenanceValidator,
  validateRequest,
  maintenanceController.resolve,
);

export default router;
