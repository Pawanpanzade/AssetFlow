import { body, param } from 'express-validator';

const passwordRules = body('password')
  .isString()
  .isLength({ min: 8 })
  .withMessage('Password must be at least 8 characters')
  .matches(/[A-Za-z]/)
  .withMessage('Password must contain at least one letter')
  .matches(/[0-9]/)
  .withMessage('Password must contain at least one number');

export const signupValidator = [
  body('firstName').isString().trim().isLength({ min: 1, max: 50 }),
  body('lastName').isString().trim().isLength({ min: 1, max: 50 }),
  body('email').isEmail().isLength({ max: 254 }).normalizeEmail(),
  passwordRules,
];

export const loginValidator = [
  body('email').isEmail().isLength({ max: 254 }).normalizeEmail(),
  body('password').isString().notEmpty(),
  body('rememberMe').optional().isBoolean().toBoolean(),
];

export const forgotPasswordValidator = [body('email').isEmail().isLength({ max: 254 }).normalizeEmail()];

export const resetPasswordValidator = [
  body('email').isEmail().isLength({ max: 254 }).normalizeEmail(),
  body('token').isString().notEmpty(),
  body('newPassword')
    .isString()
    .isLength({ min: 8 })
    .matches(/[A-Za-z]/)
    .matches(/[0-9]/),
];

export const changePasswordValidator = [
  body('currentPassword').isString().notEmpty(),
  body('newPassword')
    .isString()
    .isLength({ min: 8 })
    .matches(/[A-Za-z]/)
    .matches(/[0-9]/),
];

export const assignRoleValidator = [
  param('id').isMongoId(),
  body('roleId').isMongoId(),
];
