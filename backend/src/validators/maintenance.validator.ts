import { body, param } from 'express-validator';

export const requestMaintenanceValidator = [
  body('assetId').isMongoId(),
  body('issueDescription').isString().trim().isLength({ min: 1, max: 1000 }),
];

export const approveMaintenanceValidator = [
  param('id').isMongoId(),
  body('decision').isIn(['approved', 'rejected']),
  body('assignedTechnician').optional().isString().isLength({ max: 150 }),
];

export const maintenanceIdValidator = [param('id').isMongoId()];

export const resolveMaintenanceValidator = [
  param('id').isMongoId(),
  body('resolutionNotes').optional().isString().isLength({ max: 1000 }),
];
