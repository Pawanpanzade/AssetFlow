import { body, param } from 'express-validator';

export const createRoleValidator = [
  body('name').isString().trim().isLength({ min: 2, max: 40 }),
  body('displayName').isString().trim().isLength({ min: 2, max: 60 }),
  body('permissions').isArray(),
  body('permissions.*').isString(),
];

export const updateRoleValidator = [
  param('id').isMongoId(),
  body('displayName').optional().isString().trim().isLength({ min: 2, max: 60 }),
  body('permissions').optional().isArray(),
  body('permissions.*').optional().isString(),
  body('status').optional().isIn(['active', 'inactive']),
];

export const roleIdValidator = [param('id').isMongoId()];
