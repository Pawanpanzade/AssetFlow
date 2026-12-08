import { Router } from 'express';
import * as borrowingController from '../controllers/borrowing.controller';
import { authenticate } from '../middleware/authenticate';
import { requirePermission } from '../middleware/authorize';
import { PERMISSIONS } from '../constants/permissions';
import { validateRequest } from '../middleware/validateRequest';
import {
  borrowingIdValidator,
  borrowingReturnValidator,
  createBorrowingValidator,
  handoverValidator,
  ownerDecisionValidator,
  borrowingCancelValidator,
} from '../validators/borrowing.validator';

const router = Router();
router.use(authenticate, requirePermission(PERMISSIONS.ASSETS_VIEW));
router.get('/', borrowingController.list);
router.get('/eligible-assets', borrowingController.eligibleAssets);
router.post('/', requirePermission(PERMISSIONS.TRANSFERS_REQUEST), createBorrowingValidator, validateRequest, borrowingController.create);
router.patch('/:id/cancel', borrowingCancelValidator, validateRequest, borrowingController.cancel);
router.patch('/:id/owner-decision', ownerDecisionValidator, validateRequest, borrowingController.ownerDecision);
router.patch('/:id/handover', handoverValidator, validateRequest, borrowingController.handover);
router.patch('/:id/return', borrowingReturnValidator, validateRequest, borrowingController.returnAsset);
router.param('id', (_req, _res, next, value) => {
  if (!value) next(new Error('Borrowing id is required'));
  else next();
});

export default router;
