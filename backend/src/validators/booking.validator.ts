import { body, param } from 'express-validator';

export const createResourceValidator = [
  body('name').isString().trim().isLength({ min: 1, max: 150 }),
  body('type').isIn(['meeting_room', 'vehicle', 'projector', 'other']),
  body('location').optional().isString().isLength({ max: 200 }),
  body('capacity').optional().isInt({ min: 1 }),
];

export const updateResourceValidator = [
  param('id').isMongoId(),
  body('name').optional().isString().trim().isLength({ min: 1, max: 150 }),
  body('location').optional().isString().isLength({ max: 200 }),
  body('capacity').optional().isInt({ min: 1 }),
  body('status').optional().isIn(['available', 'inactive']),
];

export const resourceIdValidator = [param('id').isMongoId()];

export const createBookingValidator = [
  body('resourceId').isMongoId(),
  body('department').optional().isMongoId(),
  body('purpose').optional().isString().isLength({ max: 300 }),
  body('startTime').isISO8601(),
  body('endTime').isISO8601(),
];

export const bookingIdValidator = [param('id').isMongoId()];
