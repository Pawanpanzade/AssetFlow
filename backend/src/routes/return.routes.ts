import { Router } from 'express';
import { PERMISSIONS } from '../constants/permissions';
import * as returnController from '../controllers/return.controller';
import { authenticate } from '../middleware/authenticate';
import { requirePermission } from '../middleware/authorize';
import { validateRequest } from '../middleware/validateRequest';
import { decideReturnValidator, requestReturnValidator } from '../validators/return.validator';

const router = Router();

router.use(authenticate, requirePermission(PERMISSIONS.RETURNS_VIEW));

router.get('/', returnController.list);
router.post(
  '/',
  requirePermission(PERMISSIONS.RETURNS_REQUEST),
  requestReturnValidator,
  validateRequest,
  returnController.request,
);
router.patch(
  '/:id/decision',
  requirePermission(PERMISSIONS.RETURNS_APPROVE),
  decideReturnValidator,
  validateRequest,
  returnController.decide,
);

export default router;
