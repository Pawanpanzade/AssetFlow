import { body, param } from 'express-validator';

export const createCategoryValidator = [
  body('name').isString().trim().isLength({ min: 2, max: 100 }),
  body('code').isString().trim().isLength({ min: 2, max: 20 }),
  body('description').optional().isString().isLength({ max: 500 }),
];

export const updateCategoryValidator = [
  param('id').isMongoId(),
  body('name').optional().isString().trim().isLength({ min: 2, max: 100 }),
  body('description').optional().isString().isLength({ max: 500 }),
  body('status').optional().isIn(['active', 'inactive']),
];

export const categoryIdValidator = [param('id').isMongoId()];
