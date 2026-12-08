import { Router } from 'express';
import { PERMISSIONS } from '../constants/permissions';
import * as approvalController from '../controllers/approval.controller';
import { authenticate } from '../middleware/authenticate';
import { requirePermission } from '../middleware/authorize';
import { validateRequest } from '../middleware/validateRequest';
import { body, param } from 'express-validator';

const router = Router();
router.use(authenticate, requirePermission(PERMISSIONS.APPROVALS_VIEW));

router.get('/', approvalController.list);
router.get('/:id/history', param('id').isMongoId(), validateRequest, approvalController.history);
router.patch(
  '/:id/decision',
  requirePermission(PERMISSIONS.APPROVALS_DECIDE),
  [
    param('id').isMongoId(),
    body('decision').isIn(['approved', 'rejected']),
    body('remarks').optional().isString().isLength({ max: 1000 }),
  ],
  validateRequest,
  approvalController.decide,
);
router.patch(
  '/:id/reassign',
  requirePermission(PERMISSIONS.APPROVALS_MANAGE),
  [
    param('id').isMongoId(),
    body('stage').isIn(['department_head', 'asset_manager']),
    body('approverId').isMongoId(),
    body('reason').isString().trim().isLength({ min: 1, max: 1000 }),
  ],
  validateRequest,
  approvalController.reassign,
);
router.patch(
  '/:id/cancel',
  [param('id').isMongoId(), body('reason').optional().isString().isLength({ max: 1000 })],
  validateRequest,
  approvalController.cancel,
);
router.patch(
  '/:id/override',
  requirePermission(PERMISSIONS.APPROVALS_MANAGE),
  [
    param('id').isMongoId(),
    body('decision').isIn(['approved', 'rejected']),
    body('reason').isString().trim().isLength({ min: 1, max: 1000 }),
  ],
  validateRequest,
  approvalController.override,
);
router.patch(
  '/:id/escalate',
  requirePermission(PERMISSIONS.APPROVALS_MANAGE),
  [param('id').isMongoId(), body('reason').isString().trim().isLength({ min: 1, max: 1000 })],
  validateRequest,
  approvalController.escalate,
);

export default router;
