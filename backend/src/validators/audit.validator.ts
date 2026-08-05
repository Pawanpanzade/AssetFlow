import { body, param } from 'express-validator';

export const createAuditCycleValidator = [
  body('name').isString().trim().isLength({ min: 1, max: 150 }),
  body('startDate').isISO8601(),
  body('endDate').isISO8601(),
  body('assetIds').isArray({ min: 1 }),
  body('assetIds.*').isMongoId(),
  body('auditorId').isMongoId(),
];

export const auditCycleIdValidator = [param('id').isMongoId()];

export const verifyAuditDetailValidator = [
  param('id').isMongoId(),
  param('detailId').isMongoId(),
  body('verifiedStatus').isIn(['verified', 'missing', 'damaged']),
  body('remarks').optional().isString().isLength({ max: 500 }),
];
