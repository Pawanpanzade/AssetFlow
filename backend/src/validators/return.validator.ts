import { body, param } from 'express-validator';

export const requestReturnValidator = [
  body('assetId').isMongoId(),
  body('reason').optional().isString().isLength({ max: 500 }),
];

export const decideReturnValidator = [
  param('id').isMongoId(),
  body('decision').isIn(['approved', 'rejected']),
  body('condition').optional().isIn(['good', 'damaged', 'lost']),
];
