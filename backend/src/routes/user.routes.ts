import { Router } from 'express';
import { PERMISSIONS } from '../constants/permissions';
import * as userController from '../controllers/user.controller';
import { authenticate } from '../middleware/authenticate';
import { requirePermission } from '../middleware/authorize';
import { validateRequest } from '../middleware/validateRequest';
import { updateUserValidator, userIdValidator } from '../validators/user.validator';

const router = Router();

router.use(authenticate, requirePermission(PERMISSIONS.USERS_VIEW_DIRECTORY));

router.get('/', userController.list);
router.get('/:id', userIdValidator, validateRequest, userController.getOne);
router.patch(
  '/:id',
  requirePermission(PERMISSIONS.USERS_MANAGE),
  updateUserValidator,
  validateRequest,
  userController.update,
);
router.delete(
  '/:id',
  requirePermission(PERMISSIONS.USERS_MANAGE),
  userIdValidator,
  validateRequest,
  userController.remove,
);

export default router;
