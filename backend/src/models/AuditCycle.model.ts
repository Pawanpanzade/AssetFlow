import { Document, Model, model, Schema, Types } from 'mongoose';

export interface IAuditCycle extends Document {
  _id: Types.ObjectId;
  name: string;
  startDate: Date;
  endDate: Date;
  status: 'planned' | 'in_progress' | 'closed';
  createdBy: Types.ObjectId | null;
  updatedBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const auditCycleSchema = new Schema<IAuditCycle>(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: { type: String, enum: ['planned', 'in_progress', 'closed'], default: 'planned' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

export const AuditCycle: Model<IAuditCycle> = model<IAuditCycle>('AuditCycle', auditCycleSchema);
