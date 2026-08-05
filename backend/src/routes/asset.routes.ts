import { Router } from 'express';
import { PERMISSIONS } from '../constants/permissions';
import * as assetController from '../controllers/asset.controller';
import { authenticate } from '../middleware/authenticate';
import { requirePermission } from '../middleware/authorize';
import { csvUpload } from '../middleware/upload';
import { validateRequest } from '../middleware/validateRequest';
import { assetIdValidator, createAssetValidator, updateAssetValidator } from '../validators/asset.validator';

const router = Router();

router.use(authenticate);

router.get('/csv-template', requirePermission(PERMISSIONS.ASSETS_IMPORT), assetController.downloadCsvTemplate);
router.post(
  '/csv-import',
  requirePermission(PERMISSIONS.ASSETS_IMPORT),
  csvUpload.single('file'),
  assetController.bulkImport,
);

router.get('/', requirePermission(PERMISSIONS.ASSETS_VIEW), assetController.list);
router.get('/:id', assetIdValidator, validateRequest, requirePermission(PERMISSIONS.ASSETS_VIEW), assetController.getOne);
router.post(
  '/',
  requirePermission(PERMISSIONS.ASSETS_MANAGE),
  createAssetValidator,
  validateRequest,
  assetController.create,
);
router.patch(
  '/:id',
  requirePermission(PERMISSIONS.ASSETS_MANAGE),
  updateAssetValidator,
  validateRequest,
  assetController.update,
);
router.delete(
  '/:id',
  requirePermission(PERMISSIONS.ASSETS_MANAGE),
  assetIdValidator,
  validateRequest,
  assetController.remove,
);

export default router;
