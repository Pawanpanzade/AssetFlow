import { WorkerLease } from '../models/WorkerLease.model';
import { logger } from '../config/logger';

const LEASE_MS = 55_000;

export async function withWorkerLease(
  name: string,
  work: () => Promise<void>,
): Promise<void> {
  const now = new Date();
  const leaseUntil = new Date(now.getTime() + LEASE_MS);
  let lease;
  try {
    lease = await WorkerLease.findOneAndUpdate(
      { name, $or: [{ leaseUntil: { $lte: now } }, { leaseUntil: { $exists: false } }] },
      { $set: { leaseUntil } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 11000) return;
    throw error;
  }
  if (!lease || lease.leaseUntil.getTime() !== leaseUntil.getTime()) return;

  try {
    await work();
  } catch (error) {
    logger.error('Background worker failed', {
      worker: name,
      error: error instanceof Error ? error.message : error,
    });
  } finally {
    await WorkerLease.updateOne(
      { _id: lease._id, leaseUntil },
      { $set: { leaseUntil: new Date(0) } },
    );
  }
}
