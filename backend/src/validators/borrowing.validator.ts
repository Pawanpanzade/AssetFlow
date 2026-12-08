import { body, param } from 'express-validator';

export const createBorrowingValidator = [
  body('ownerId').isMongoId(),
  body('assetId').isMongoId(),
  body('purpose').isString().trim().isLength({ min: 1, max: 1000 }),
  body('startDate').isISO8601(),
  body('endDate').isISO8601(),
  body('remarks').optional().isString().isLength({ max: 1000 }),
];

export const borrowingIdValidator = [param('id').isMongoId()];
export const borrowingCancelValidator = [
  ...borrowingIdValidator,
  body('reason').isString().trim().isLength({ min: 1, max: 1000 }),
];
export const ownerDecisionValidator = [
  ...borrowingIdValidator,
  body('decision').isIn(['approved', 'rejected']),
  body('remarks').optional().isString().isLength({ max: 1000 }),
];
export const handoverValidator = [
  ...borrowingIdValidator,
  body('condition').isIn(['good', 'damaged']),
];
export const borrowingReturnValidator = [
  ...borrowingIdValidator,
  body('condition').isIn(['good', 'damaged', 'lost']),
  body('remarks').optional().isString().isLength({ max: 1000 }),
];
