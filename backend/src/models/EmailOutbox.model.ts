import { Document, Model, model, Schema, Types } from 'mongoose';

export interface IEmailOutbox extends Document {
  _id: Types.ObjectId;
  to: string;
  subject: string;
  text: string;
  status: 'pending' | 'sent' | 'failed';
  attempts: number;
  nextAttemptAt: Date;
  lastError: string;
  sentAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IEmailOutbox>(
  {
    to: { type: String, required: true, trim: true },
    subject: { type: String, required: true, maxlength: 200 },
    text: { type: String, required: true, maxlength: 10000 },
    status: { type: String, enum: ['pending', 'sent', 'failed'], default: 'pending', index: true },
    attempts: { type: Number, default: 0 },
    nextAttemptAt: { type: Date, default: Date.now, index: true },
    lastError: { type: String, default: '' },
    sentAt: { type: Date, default: null },
  },
  { timestamps: true },
);

schema.index({ status: 1, nextAttemptAt: 1 });

export const EmailOutbox: Model<IEmailOutbox> = model<IEmailOutbox>('EmailOutbox', schema);
