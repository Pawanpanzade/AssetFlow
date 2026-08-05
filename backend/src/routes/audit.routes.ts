import { Router } from 'express';
import { PERMISSIONS } from '../constants/permissions';
import * as auditController from '../controllers/audit.controller';
import { authenticate } from '../middleware/authenticate';
import { requirePermission } from '../middleware/authorize';
import { validateRequest } from '../middleware/validateRequest';
import {
  auditCycleIdValidator,
  createAuditCycleValidator,
  verifyAuditDetailValidator,
} from '../validators/audit.validator';

const router = Router();

router.use(authenticate, requirePermission(PERMISSIONS.AUDITS_VIEW));

router.get('/', auditController.listCycles);
router.post(
  '/',
  requirePermission(PERMISSIONS.AUDITS_MANAGE),
  createAuditCycleValidator,
  validateRequest,
  auditController.createCycle,
);
router.patch(
  '/:id/start',
  requirePermission(PERMISSIONS.AUDITS_MANAGE),
  auditCycleIdValidator,
  validateRequest,
  auditController.startCycle,
);
router.patch(
  '/:id/close',
  requirePermission(PERMISSIONS.AUDITS_MANAGE),
  auditCycleIdValidator,
  validateRequest,
  auditController.closeCycle,
);
router.get('/:id/details', auditCycleIdValidator, validateRequest, auditController.listDetails);
router.patch(
  '/:id/details/:detailId',
  requirePermission(PERMISSIONS.AUDITS_VERIFY),
  verifyAuditDetailValidator,
  validateRequest,
  auditController.verifyDetail,
);

export default router;
