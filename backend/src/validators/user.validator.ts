import { body, param } from 'express-validator';

export const userIdValidator = [param('id').isMongoId()];

export const updateUserValidator = [
  param('id').isMongoId(),
  body('firstName').optional().isString().trim().isLength({ min: 1, max: 50 }),
  body('lastName').optional().isString().trim().isLength({ min: 1, max: 50 }),
  body('department').optional({ nullable: true }).isMongoId(),
  body('isActive').optional().isBoolean().toBoolean(),
  body('status').optional().isIn(['active', 'inactive', 'suspended']),
];
