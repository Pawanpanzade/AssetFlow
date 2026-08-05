import { Document, Model, model, Schema, Types } from 'mongoose';

export interface IAuditDetail extends Document {
  _id: Types.ObjectId;
  auditCycle: Types.ObjectId;
  asset: Types.ObjectId;
  auditor: Types.ObjectId;
  verifiedStatus: 'pending' | 'verified' | 'missing' | 'damaged';
  remarks: string;
  verifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const auditDetailSchema = new Schema<IAuditDetail>(
  {
    auditCycle: { type: Schema.Types.ObjectId, ref: 'AuditCycle', required: true },
    asset: { type: Schema.Types.ObjectId, ref: 'Asset', required: true },
    auditor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    verifiedStatus: {
      type: String,
      enum: ['pending', 'verified', 'missing', 'damaged'],
      default: 'pending',
    },
    remarks: { type: String, default: '', maxlength: 500 },
    verifiedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

auditDetailSchema.index({ auditCycle: 1, asset: 1 }, { unique: true });

export const AuditDetail: Model<IAuditDetail> = model<IAuditDetail>('AuditDetail', auditDetailSchema);
