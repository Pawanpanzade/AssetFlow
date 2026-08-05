import { Request, Response } from 'express';
import { env } from '../config/env';
import { IRole } from '../models/Role.model';
import { IUser } from '../models/User.model';
import * as authService from '../services/auth.service';
import { ApiError } from '../utils/ApiError';
import { apiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

const REFRESH_COOKIE_NAME = 'refreshToken';
const REFRESH_COOKIE_PATH = '/api/v1/auth';

function setRefreshCookie(res: Response, token: string, maxAgeMs: number): void {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    path: REFRESH_COOKIE_PATH,
    maxAge: maxAgeMs,
  });
}

function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, { path: REFRESH_COOKIE_PATH });
}

function serializeUser(user: IUser, role: IRole) {
  return {
    id: user._id.toString(),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    department: user.department,
    lastLoginAt: user.lastLoginAt,
    role: {
      id: role._id.toString(),
      name: role.name,
      displayName: role.displayName,
      permissions: role.permissions,
    },
  };
}

function requestMeta(req: Request) {
  return { ip: req.ip, userAgent: req.headers['user-agent'] };
}

export const signup = asyncHandler(async (req: Request, res: Response) => {
  const { user, role } = await authService.signup(req.body);
  res.status(201).json(apiResponse('Account created successfully', serializeUser(user, role)));
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { user, role, tokens } = await authService.login(req.body, requestMeta(req));
  setRefreshCookie(res, tokens.refreshToken, tokens.refreshCookieMaxAgeMs);
  res.status(200).json(
    apiResponse('Login successful', {
      accessToken: tokens.accessToken,
      user: serializeUser(user, role),
    }),
  );
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!refreshToken) {
    throw ApiError.unauthorized('Refresh token missing');
  }

  const tokens = await authService.refresh(refreshToken);
  setRefreshCookie(res, tokens.refreshToken, tokens.refreshCookieMaxAgeMs);
  res.status(200).json(apiResponse('Token refreshed', { accessToken: tokens.accessToken }));
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  clearRefreshCookie(res);
  res.status(200).json(apiResponse('Logged out successfully'));
});

export const logoutAll = asyncHandler(async (req: Request, res: Response) => {
  await authService.logoutAll(req.user!.id);
  clearRefreshCookie(res);
  res.status(200).json(apiResponse('Logged out from all devices'));
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const { user, role } = await authService.getMe(req.user!.id);
  res.status(200).json(apiResponse('Current user', serializeUser(user, role)));
});

export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  await authService.changePassword(req.user!.id, req.body);
  res.status(200).json(apiResponse('Password changed successfully'));
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const { resetLink } = await authService.forgotPassword(req.body.email);
  res.status(200).json(
    apiResponse(
      'If that email exists, a reset link has been generated',
      resetLink ? { resetLink } : null,
    ),
  );
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  await authService.resetPassword(req.body);
  res.status(200).json(apiResponse('Password has been reset successfully'));
});

export const assignRole = asyncHandler(async (req: Request, res: Response) => {
  const { user, role } = await authService.assignRole(req.user!.id, req.params.id, req.body.roleId);
  res.status(200).json(apiResponse('Role updated successfully', serializeUser(user, role)));
});
