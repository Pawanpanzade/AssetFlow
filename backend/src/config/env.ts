import dotenv from 'dotenv';

dotenv.config();

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  nodeEnv: required('NODE_ENV', 'development'),
  port: parseInt(required('PORT', '5000'), 10),

  mongoUri: required('MONGO_URI'),

  jwtAccessSecret: required('JWT_ACCESS_SECRET'),
  jwtRefreshSecret: required('JWT_REFRESH_SECRET'),
  jwtAccessExpiresIn: required('JWT_ACCESS_EXPIRES_IN', '15m'),
  jwtRefreshExpiresIn: required('JWT_REFRESH_EXPIRES_IN', '7d'),

  cookieSecret: required('COOKIE_SECRET'),
  clientUrl: required('CLIENT_URL', 'http://localhost:5173'),
  authRateLimit: parseInt(
    required('AUTH_RATE_LIMIT', process.env.NODE_ENV === 'production' ? '10' : '1000'),
    10,
  ),

  bcryptSaltRounds: parseInt(required('BCRYPT_SALT_ROUNDS', '10'), 10),

  accountLockMaxAttempts: parseInt(required('ACCOUNT_LOCK_MAX_ATTEMPTS', '5'), 10),
  accountLockDurationMinutes: parseInt(required('ACCOUNT_LOCK_DURATION_MINUTES', '15'), 10),
  smtpHost: process.env.SMTP_HOST ?? '',
  smtpPort: parseInt(process.env.SMTP_PORT ?? '587', 10),
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: process.env.SMTP_USER ?? '',
  smtpPassword: process.env.SMTP_PASSWORD ?? '',
  smtpFrom: process.env.SMTP_FROM ?? '',

  isProduction: process.env.NODE_ENV === 'production',
};
