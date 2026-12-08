import { body, param } from 'express-validator';
import { ASSET_STATUSES } from '../models/Asset.model';

export const createAssetValidator = [
  body('name').isString().trim().isLength({ min: 1, max: 150 }),
  body('category').isMongoId(),
  body('serialNumber').optional().isString().trim().isLength({ min: 1, max: 100 }),
  body('description').optional().isString().isLength({ max: 1000 }),
  body('department').optional({ nullable: true }).isMongoId(),
  body('purchaseDate').optional().isISO8601(),
  body('purchaseCost').optional().isFloat({ min: 0 }),
  body('warrantyExpiryDate').optional().isISO8601(),
];

export const updateAssetValidator = [
  param('id').isMongoId(),
  body('name').optional().isString().trim().isLength({ min: 1, max: 150 }),
  body('category').optional().isMongoId(),
  body('description').optional().isString().isLength({ max: 1000 }),
  body('department').optional({ nullable: true }).isMongoId(),
  body('purchaseDate').optional().isISO8601(),
  body('purchaseCost').optional().isFloat({ min: 0 }),
  body('warrantyExpiryDate').optional().isISO8601(),
  body('status').optional().isIn(ASSET_STATUSES),
];

export const assetIdValidator = [param('id').isMongoId()];
