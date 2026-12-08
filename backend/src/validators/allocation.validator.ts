import { body, param } from 'express-validator';

export const allocateAssetValidator = [
  body('assetId').isMongoId(),
  body('employeeId').isMongoId(),
  body('notes').optional().isString().isLength({ max: 500 }),
];

export const allocationIdValidator = [param('id').isMongoId()];
export const requestAllocationValidator = [
  body('assetId').isMongoId(),
  body('reason').optional().isString().isLength({ max: 1000 }),
];
