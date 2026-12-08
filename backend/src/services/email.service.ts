import nodemailer from 'nodemailer';
import { EmailOutbox } from '../models/EmailOutbox.model';
import { env } from '../config/env';
import { logger } from '../config/logger';

const transporter = env.smtpHost
  ? nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: env.smtpUser ? { user: env.smtpUser, pass: env.smtpPassword } : undefined,
    })
  : null;

export async function queueEmail(input: { to: string; subject: string; text: string }): Promise<void> {
  await EmailOutbox.create(input);
}

export async function processEmailOutbox(): Promise<void> {
  if (!transporter || !env.smtpFrom) return;
  const messages = await EmailOutbox.find({
    status: 'pending',
    nextAttemptAt: { $lte: new Date() },
  }).sort({ createdAt: 1 }).limit(20);
  for (const message of messages) {
    try {
      await transporter.sendMail({
        from: env.smtpFrom,
        to: message.to,
        subject: message.subject,
        text: message.text,
      });
      message.status = 'sent';
      message.sentAt = new Date();
      await message.save();
    } catch (error) {
      message.attempts += 1;
      message.lastError = error instanceof Error ? error.message : String(error);
      message.status = message.attempts >= 5 ? 'failed' : 'pending';
      message.nextAttemptAt = new Date(Date.now() + Math.min(60, 2 ** message.attempts) * 60_000);
      await message.save();
      logger.error('Email delivery failed', { id: message._id.toString(), error: message.lastError });
    }
  }
}
