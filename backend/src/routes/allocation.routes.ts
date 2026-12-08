import { Router } from 'express';
import { PERMISSIONS } from '../constants/permissions';
import * as allocationController from '../controllers/allocation.controller';
import { authenticate } from '../middleware/authenticate';
import { requirePermission } from '../middleware/authorize';
import { validateRequest } from '../middleware/validateRequest';
import { allocateAssetValidator, allocationIdValidator, requestAllocationValidator } from '../validators/allocation.validator';

const router = Router();

router.use(authenticate);

router.get('/mine', allocationController.listMine);

router.get('/', requirePermission(PERMISSIONS.ALLOCATIONS_VIEW), allocationController.list);
router.get(
  '/:id',
  requirePermission(PERMISSIONS.ALLOCATIONS_VIEW),
  allocationIdValidator,
  validateRequest,
  allocationController.getOne,
);
router.post(
  '/',
  requirePermission(PERMISSIONS.ALLOCATIONS_MANAGE),
  allocateAssetValidator,
  validateRequest,
  allocationController.allocate,
);
router.post(
  '/request',
  requirePermission(PERMISSIONS.ALLOCATIONS_REQUEST),
  requestAllocationValidator,
  validateRequest,
  allocationController.request,
);

export default router;
