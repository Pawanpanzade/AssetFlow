import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { Types } from 'mongoose';
import { env } from '../config/env';
import { ROLE_NAMES } from '../constants/roles';
import { IRole, Role } from '../models/Role.model';
import { IUser, User } from '../models/User.model';
import { Department } from '../models/Department.model';
import { ApiError } from '../utils/ApiError';
import { recordActivity } from './activityLog.service';
import {
  AccessTokenPayload,
  refreshCookieMaxAgeMs,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from './token.service';

type RequestMeta = Record<string, unknown>;

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  refreshCookieMaxAgeMs: number;
}

function toAccessTokenPayload(user: IUser, role: IRole): AccessTokenPayload {
  return {
    sub: user._id.toString(),
    roleId: role._id.toString(),
    roleName: role.name,
    permissions: role.permissions,
  };
}

async function issueTokens(user: IUser, role: IRole, rememberMe: boolean): Promise<AuthTokens> {
  const accessToken = signAccessToken(toAccessTokenPayload(user, role));
  const refreshToken = signRefreshToken(
    { sub: user._id.toString(), ver: user.refreshTokenVersion },
    rememberMe,
  );
  return { accessToken, refreshToken, refreshCookieMaxAgeMs: refreshCookieMaxAgeMs(rememberMe) };
}

export async function signup(input: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}): Promise<{ user: IUser; role: IRole }> {
  const existing = await User.findOne({ email: input.email, isDeleted: false });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const employeeRole = await Role.findOne({ name: ROLE_NAMES.EMPLOYEE, isDeleted: false });
  if (!employeeRole) {
    throw ApiError.internal('Employee role is not seeded. Run the seed script.');
  }

  const passwordHash = await bcrypt.hash(input.password, env.bcryptSaltRounds);

  const user = await User.create({
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email,
    passwordHash,
    role: employeeRole._id,
  });

  await recordActivity({
    actor: user._id,
    action: 'auth.signup',
    targetType: 'User',
    targetId: user._id,
    metadata: { email: user.email },
  });

  return { user, role: employeeRole };
}

export async function login(
  input: { email: string; password: string; rememberMe: boolean },
  meta: RequestMeta,
): Promise<{ user: IUser; role: IRole; tokens: AuthTokens }> {
  const user = await User.findOne({ email: input.email, isDeleted: false }).select('+passwordHash');

  if (!user) {
    await recordActivity({
      actor: null,
      action: 'auth.login_failed',
      targetType: 'User',
      metadata: { email: input.email, reason: 'no_such_user', ...meta },
    });
    throw ApiError.unauthorized('Invalid email or password');
  }

  if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
    await recordActivity({
      actor: user._id,
      action: 'auth.login_failed',
      targetType: 'User',
      targetId: user._id,
      metadata: { reason: 'account_locked', ...meta },
    });
    throw new ApiError(423, 'Account is temporarily locked due to repeated failed login attempts');
  }

  if (!user.isActive || user.status !== 'active') {
    await recordActivity({
      actor: user._id,
      action: 'auth.login_blocked',
      targetType: 'User',
      targetId: user._id,
      metadata: { reason: 'inactive_account', ...meta },
    });
    throw ApiError.forbidden('Account is not active');
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);

  if (!isPasswordValid) {
    user.failedLoginAttempts += 1;

    let lockedNow = false;
    if (user.failedLoginAttempts >= env.accountLockMaxAttempts) {
      user.lockUntil = new Date(Date.now() + env.accountLockDurationMinutes * 60 * 1000);
      lockedNow = true;
    }
    await user.save();

    await recordActivity({
      actor: user._id,
      action: lockedNow ? 'auth.account_locked' : 'auth.login_failed',
      targetType: 'User',
      targetId: user._id,
      metadata: { reason: 'bad_password', attempts: user.failedLoginAttempts, ...meta },
    });

    throw ApiError.unauthorized('Invalid email or password');
  }

  const role = await Role.findById(user.role);
  if (!role) {
    throw ApiError.internal('User role could not be resolved');
  }

  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  user.lastLoginAt = new Date();
  await user.save();

  const tokens = await issueTokens(user, role, input.rememberMe);

  await recordActivity({
    actor: user._id,
    action: 'auth.login',
    targetType: 'User',
    targetId: user._id,
    metadata: meta,
  });

  return { user, role, tokens };
}

export async function refresh(refreshToken: string): Promise<AuthTokens> {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  const user = await User.findOne({ _id: payload.sub, isDeleted: false });
  if (!user || !user.isActive || user.status !== 'active') {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  if (user.refreshTokenVersion !== payload.ver) {
    throw ApiError.unauthorized('Session has been revoked, please log in again');
  }

  const role = await Role.findById(user.role);
  if (!role) {
    throw ApiError.internal('User role could not be resolved');
  }

  return issueTokens(user, role, false);
}

export async function logoutAll(userId: string): Promise<void> {
  await User.findByIdAndUpdate(userId, { $inc: { refreshTokenVersion: 1 } });
  await recordActivity({ actor: userId, action: 'auth.logout_all', targetType: 'User', targetId: userId });
}

export async function getMe(userId: string): Promise<{ user: IUser; role: IRole }> {
  const user = await User.findOne({ _id: userId, isDeleted: false });
  if (!user) {
    throw ApiError.notFound('User not found');
  }
  const role = await Role.findById(user.role);
  if (!role) {
    throw ApiError.internal('User role could not be resolved');
  }
  return { user, role };
}

export async function changePassword(
  userId: string,
  input: { currentPassword: string; newPassword: string },
): Promise<void> {
  const user = await User.findOne({ _id: userId, isDeleted: false }).select('+passwordHash');
  if (!user) {
    throw ApiError.notFound('User not found');
  }

  const isValid = await bcrypt.compare(input.currentPassword, user.passwordHash);
  if (!isValid) {
    throw ApiError.badRequest('Current password is incorrect');
  }

  user.passwordHash = await bcrypt.hash(input.newPassword, env.bcryptSaltRounds);
  user.refreshTokenVersion += 1;
  await user.save();

  await recordActivity({
    actor: user._id,
    action: 'auth.password_changed',
    targetType: 'User',
    targetId: user._id,
  });
}

export async function forgotPassword(email: string): Promise<{ resetLink: string | null }> {
  const user = await User.findOne({ email, isDeleted: false });

  if (!user) {
    return { resetLink: null };
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.passwordResetTokenHash = tokenHash;
  user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  await recordActivity({
    actor: user._id,
    action: 'auth.password_reset_requested',
    targetType: 'User',
    targetId: user._id,
  });

  const resetLink = `${env.clientUrl}/reset-password?token=${rawToken}&email=${encodeURIComponent(email)}`;
  return { resetLink: env.isProduction ? null : resetLink };
}

export async function resetPassword(input: { email: string; token: string; newPassword: string }): Promise<void> {
  const tokenHash = crypto.createHash('sha256').update(input.token).digest('hex');

  const user = await User.findOne({
    email: input.email,
    passwordResetTokenHash: tokenHash,
    isDeleted: false,
  }).select('+passwordHash +passwordResetTokenHash');

  if (!user || !user.passwordResetExpires || user.passwordResetExpires.getTime() < Date.now()) {
    throw ApiError.badRequest('Reset token is invalid or has expired');
  }

  user.passwordHash = await bcrypt.hash(input.newPassword, env.bcryptSaltRounds);
  user.passwordResetTokenHash = null;
  user.passwordResetExpires = null;
  user.refreshTokenVersion += 1;
  await user.save();

  await recordActivity({
    actor: user._id,
    action: 'auth.password_reset',
    targetType: 'User',
    targetId: user._id,
  });
}

export async function assignRole(
  adminId: string,
  targetUserId: string,
  roleId: string,
): Promise<{ user: IUser; role: IRole }> {
  if (!Types.ObjectId.isValid(roleId)) {
    throw ApiError.badRequest('Invalid roleId');
  }

  const role = await Role.findOne({ _id: roleId, isDeleted: false, status: 'active' });
  if (!role) {
    throw ApiError.badRequest('Role not found or inactive');
  }

  const user = await User.findOne({ _id: targetUserId, isDeleted: false });
  if (!user) {
    throw ApiError.notFound('User not found');
  }
  if (role.name === ROLE_NAMES.DEPARTMENT_HEAD && !user.department) {
    throw ApiError.badRequest('Assign this Department Head to a department before changing the role');
  }

  const previousRoleId = user.role.toString();
  user.role = role._id;
  user.refreshTokenVersion += 1;
  user.updatedBy = new Types.ObjectId(adminId);
  await user.save();
  if (role.name === ROLE_NAMES.DEPARTMENT_HEAD && user.department) {
    await Department.findByIdAndUpdate(user.department, { $set: { head: user._id } });
  }

  await recordActivity({
    actor: adminId,
    action: 'auth.role_assigned',
    targetType: 'User',
    targetId: user._id,
    metadata: { previousRoleId, newRoleId: roleId },
  });

  return { user, role };
}
