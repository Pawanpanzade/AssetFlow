import { body, param } from 'express-validator';

export const createDepartmentValidator = [
  body('name').isString().trim().isLength({ min: 2, max: 100 }),
  body('code').isString().trim().isLength({ min: 2, max: 20 }),
  body('description').optional().isString().isLength({ max: 500 }),
  body('head').optional({ nullable: true }).isMongoId(),
];

export const updateDepartmentValidator = [
  param('id').isMongoId(),
  body('name').optional().isString().trim().isLength({ min: 2, max: 100 }),
  body('description').optional().isString().isLength({ max: 500 }),
  body('head').optional({ nullable: true }).isMongoId(),
  body('status').optional().isIn(['active', 'inactive']),
];

export const departmentIdValidator = [param('id').isMongoId()];
