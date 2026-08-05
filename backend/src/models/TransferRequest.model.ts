import { Document, Model, model, Schema, Types } from 'mongoose';

export interface ITransferRequest extends Document {
  _id: Types.ObjectId;
  asset: Types.ObjectId;
  fromEmployee: Types.ObjectId;
  toEmployee: Types.ObjectId;
  requestedBy: Types.ObjectId;
  approvedBy: Types.ObjectId | null;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  reason: string;
  decisionNotes: string;
  requestedAt: Date;
  decidedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const transferRequestSchema = new Schema<ITransferRequest>(
  {
    asset: { type: Schema.Types.ObjectId, ref: 'Asset', required: true },
    fromEmployee: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    toEmployee: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    requestedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'completed'], default: 'pending' },
    reason: { type: String, default: '', maxlength: 500 },
    decisionNotes: { type: String, default: '', maxlength: 500 },
    requestedAt: { type: Date, default: Date.now },
    decidedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

transferRequestSchema.index({ asset: 1, status: 1 });

export const TransferRequest: Model<ITransferRequest> = model<ITransferRequest>(
  'TransferRequest',
  transferRequestSchema,
);
