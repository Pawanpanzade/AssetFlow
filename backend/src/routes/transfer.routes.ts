import { Router } from 'express';
import { PERMISSIONS } from '../constants/permissions';
import * as transferController from '../controllers/transfer.controller';
import { authenticate } from '../middleware/authenticate';
import { requirePermission } from '../middleware/authorize';
import { validateRequest } from '../middleware/validateRequest';
import { decideTransferValidator, requestTransferValidator } from '../validators/transfer.validator';

const router = Router();

router.use(authenticate, requirePermission(PERMISSIONS.TRANSFERS_VIEW));

router.get('/', transferController.list);
router.post(
  '/',
  requirePermission(PERMISSIONS.TRANSFERS_REQUEST),
  requestTransferValidator,
  validateRequest,
  transferController.request,
);
router.patch(
  '/:id/decision',
  requirePermission(PERMISSIONS.TRANSFERS_APPROVE),
  decideTransferValidator,
  validateRequest,
  transferController.decide,
);

export default router;
