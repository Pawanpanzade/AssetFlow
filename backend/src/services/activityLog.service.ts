import { Types } from 'mongoose';
import { logger } from '../config/logger';
import { ActivityLog } from '../models/ActivityLog.model';

interface RecordActivityInput {
  actor: Types.ObjectId | string | null;
  action: string;
  targetType: string;
  targetId?: Types.ObjectId | string | null;
  metadata?: Record<string, unknown>;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}

export async function recordActivity(input: RecordActivityInput): Promise<void> {
  try {
    await ActivityLog.create({
      actor: input.actor,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId ?? null,
      metadata: input.metadata ?? {},
      before: input.before ?? null,
      after: input.after ?? null,
    });
  } catch (err) {
    logger.error('Failed to record activity log', {
      action: input.action,
      error: err instanceof Error ? err.message : err,
    });
  }
}
