import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { ROLE_NAMES, SEED_ROLES } from '../constants/roles';
import { Role } from '../models/Role.model';
import { User } from '../models/User.model';

dotenv.config();

async function seedRoles(): Promise<Map<string, mongoose.Types.ObjectId>> {
  const roleIdByName = new Map<string, mongoose.Types.ObjectId>();

  for (const seedRole of SEED_ROLES) {
    const role = await Role.findOneAndUpdate(
      { name: seedRole.name },
      {
        $set: {
          name: seedRole.name,
          displayName: seedRole.displayName,
          permissions: seedRole.permissions,
          isSystemRole: true,
        },
      },
      { upsert: true, new: true },
    );
    roleIdByName.set(seedRole.name, role._id);
    logger.info(`Role ready: ${seedRole.name}`);
  }

  return roleIdByName;
}

async function seedAdmin(adminRoleId: mongoose.Types.ObjectId): Promise<void> {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminFirstName = process.env.ADMIN_FIRST_NAME ?? 'System';
  const adminLastName = process.env.ADMIN_LAST_NAME ?? 'Administrator';

  if (!adminEmail || !adminPassword) {
    logger.warn('ADMIN_EMAIL / ADMIN_PASSWORD not set — skipping bootstrap Admin creation');
    return;
  }

  const existingAdmin = await User.findOne({ role: adminRoleId });
  if (existingAdmin) {
    logger.info('Admin account already exists — skipping');
    return;
  }

  const passwordHash = await bcrypt.hash(adminPassword, env.bcryptSaltRounds);

  await User.create({
    firstName: adminFirstName,
    lastName: adminLastName,
    email: adminEmail.toLowerCase(),
    passwordHash,
    role: adminRoleId,
  });

  logger.info(`Bootstrap Admin created: ${adminEmail}`);
}

async function main(): Promise<void> {
  await mongoose.connect(env.mongoUri);
  logger.info('Seed script connected to MongoDB');

  const roleIdByName = await seedRoles();
  const adminRoleId = roleIdByName.get(ROLE_NAMES.ADMIN);
  if (!adminRoleId) {
    throw new Error('Admin role failed to seed');
  }

  await seedAdmin(adminRoleId);

  await mongoose.disconnect();
  logger.info('Seed complete');
}

main().catch((err) => {
  logger.error('Seed script failed', { error: err instanceof Error ? err.message : err });
  process.exit(1);
});
