import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env';
import * as authController from '../controllers/auth.controller';
import { authenticate } from '../middleware/authenticate';
import { requirePermission } from '../middleware/authorize';
import { validateRequest } from '../middleware/validateRequest';
import { PERMISSIONS } from '../constants/permissions';
import {
  assignRoleValidator,
  changePasswordValidator,
  forgotPasswordValidator,
  loginValidator,
  resetPasswordValidator,
  signupValidator,
} from '../validators/auth.validator';

const router = Router();

function sensitiveActionLimiter() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: env.authRateLimit,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => env.nodeEnv === 'test',
  });
}

router.post(
  '/signup',
  sensitiveActionLimiter(),
  signupValidator,
  validateRequest,
  authController.signup,
);
router.post(
  '/login',
  sensitiveActionLimiter(),
  loginValidator,
  validateRequest,
  authController.login,
);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.post('/logout-all', authenticate, authController.logoutAll);
router.get('/me', authenticate, authController.me);

router.post(
  '/forgot-password',
  sensitiveActionLimiter(),
  forgotPasswordValidator,
  validateRequest,
  authController.forgotPassword,
);
router.post(
  '/reset-password',
  sensitiveActionLimiter(),
  resetPasswordValidator,
  validateRequest,
  authController.resetPassword,
);
router.post(
  '/change-password',
  authenticate,
  changePasswordValidator,
  validateRequest,
  authController.changePassword,
);

router.patch(
  '/users/:id/role',
  authenticate,
  requirePermission(PERMISSIONS.USERS_MANAGE_ROLES),
  assignRoleValidator,
  validateRequest,
  authController.assignRole,
);

export default router;
