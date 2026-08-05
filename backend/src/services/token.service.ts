import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export interface AccessTokenPayload {
  sub: string;
  roleId: string;
  roleName: string;
  permissions: string[];
}

export interface RefreshTokenPayload {
  sub: string;
  ver: number;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.jwtAccessSecret, { expiresIn: env.jwtAccessExpiresIn as jwt.SignOptions['expiresIn'] });
}

export function signRefreshToken(payload: RefreshTokenPayload, rememberMe: boolean): string {
  const expiresIn = rememberMe ? '30d' : env.jwtRefreshExpiresIn;
  return jwt.sign(payload, env.jwtRefreshSecret, { expiresIn: expiresIn as jwt.SignOptions['expiresIn'] });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.jwtAccessSecret) as AccessTokenPayload;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, env.jwtRefreshSecret) as RefreshTokenPayload;
}

export function refreshCookieMaxAgeMs(rememberMe: boolean): number {
  const days = rememberMe ? 30 : 7;
  return days * 24 * 60 * 60 * 1000;
}
