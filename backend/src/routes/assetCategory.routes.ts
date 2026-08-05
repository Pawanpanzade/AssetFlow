import { Router } from 'express';
import { PERMISSIONS } from '../constants/permissions';
import * as categoryController from '../controllers/assetCategory.controller';
import { authenticate } from '../middleware/authenticate';
import { requirePermission } from '../middleware/authorize';
import { validateRequest } from '../middleware/validateRequest';
import {
  categoryIdValidator,
  createCategoryValidator,
  updateCategoryValidator,
} from '../validators/assetCategory.validator';

const router = Router();

router.use(authenticate);

router.get('/', requirePermission(PERMISSIONS.CATEGORIES_VIEW), categoryController.list);
router.post(
  '/',
  requirePermission(PERMISSIONS.CATEGORIES_MANAGE),
  createCategoryValidator,
  validateRequest,
  categoryController.create,
);
router.patch(
  '/:id',
  requirePermission(PERMISSIONS.CATEGORIES_MANAGE),
  updateCategoryValidator,
  validateRequest,
  categoryController.update,
);
router.delete(
  '/:id',
  requirePermission(PERMISSIONS.CATEGORIES_MANAGE),
  categoryIdValidator,
  validateRequest,
  categoryController.remove,
);

export default router;
