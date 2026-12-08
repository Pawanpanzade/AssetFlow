import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { User } from '../models/User.model';

dotenv.config();

async function resetAdminPassword(): Promise<void> {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    logger.error('ADMIN_EMAIL or ADMIN_PASSWORD not set in .env');
    return;
  }

  const adminUser = await User.findOne({ email: adminEmail.toLowerCase() });
  if (!adminUser) {
    logger.error(`No user found with email: ${adminEmail}`);
    return;
  }

  const passwordHash = await bcrypt.hash(adminPassword, env.bcryptSaltRounds);
  adminUser.passwordHash = passwordHash;
  adminUser.failedLoginAttempts = 0;
  adminUser.lockUntil = null;
  adminUser.isActive = true;
  adminUser.status = 'active';
  await adminUser.save();

  logger.info(`Password successfully reset for admin: ${adminEmail}`);
}

async function main(): Promise<void> {
  await mongoose.connect(env.mongoUri);
  logger.info('Connected to MongoDB');

  await resetAdminPassword();

  await mongoose.disconnect();
  logger.info('Reset complete');
}

main().catch((err) => {
  logger.error('Script failed', { error: err instanceof Error ? err.message : err });
  process.exit(1);
});
