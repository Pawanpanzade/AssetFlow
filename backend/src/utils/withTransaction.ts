import mongoose, { ClientSession } from 'mongoose';
import { logger } from '../config/logger';
import { env } from '../config/env';

export async function withTransaction<T>(work: (session: ClientSession) => Promise<T>): Promise<T> {
  if (!env.mongoUri.includes('replicaSet=')) {
    logger.warn('MongoDB is running without replica-set transactions; executing workflow without a transaction');
    return work(null as unknown as ClientSession);
  }
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
