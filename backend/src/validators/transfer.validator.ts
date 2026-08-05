import { body, param } from 'express-validator';

export const requestTransferValidator = [
  body('assetId').isMongoId(),
  body('toEmployeeId').isMongoId(),
  body('reason').optional().isString().isLength({ max: 500 }),
];

export const decideTransferValidator = [
  param('id').isMongoId(),
  body('decision').isIn(['approved', 'rejected']),
  body('notes').optional().isString().isLength({ max: 500 }),
];
