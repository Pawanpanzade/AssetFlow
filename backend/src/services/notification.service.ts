import { Types } from 'mongoose';
import { logger } from '../config/logger';
import { Notification } from '../models/Notification.model';
import { PaginationParams } from '../utils/pagination';
import { queueEmail } from './email.service';
import { User } from '../models/User.model';

interface NotifyInput {
  recipient: Types.ObjectId | string;
  type: string;
  title: string;
  message: string;
  relatedEntityType?: string;
  relatedEntityId?: Types.ObjectId | string;
}

export async function notify(input: NotifyInput): Promise<void> {
  try {
    await Notification.create({
      recipient: input.recipient,
      type: input.type,
      title: input.title,
      message: input.message,
      relatedEntityType: input.relatedEntityType ?? null,
      relatedEntityId: input.relatedEntityId ?? null,
    });
    const recipient = await User.findById(input.recipient).select('email');
    if (recipient?.email && process.env.SMTP_HOST) {
      await queueEmail({
        to: recipient.email,
        subject: `AssetFlow: ${input.title}`,
        text: input.message,
      });
    }
  } catch (err) {
    logger.error('Failed to create notification', {
      type: input.type,
      error: err instanceof Error ? err.message : err,
    });
  }
}

export async function listForUser(userId: string, pagination: PaginationParams) {
  const filter = { recipient: userId };
  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: userId, isRead: false }),
  ]);
  return { items, total, unreadCount };
}

export async function markRead(userId: string, id: string): Promise<void> {
  await Notification.updateOne({ _id: id, recipient: userId }, { $set: { isRead: true } });
}

export async function markAllRead(userId: string): Promise<void> {
  await Notification.updateMany({ recipient: userId, isRead: false }, { $set: { isRead: true } });
}
