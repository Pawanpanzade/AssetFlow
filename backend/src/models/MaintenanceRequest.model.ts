import { Document, Model, model, Schema, Types } from 'mongoose';

export interface IMaintenanceRequest extends Document {
  _id: Types.ObjectId;
  asset: Types.ObjectId;
  requestedBy: Types.ObjectId;
  approvedBy: Types.ObjectId | null;
  assignedTechnician: string;
  issueDescription: string;
  status: 'requested' | 'approved' | 'rejected' | 'in_progress' | 'resolved';
  resolutionNotes: string;
  requestedAt: Date;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const maintenanceRequestSchema = new Schema<IMaintenanceRequest>(
  {
    asset: { type: Schema.Types.ObjectId, ref: 'Asset', required: true },
    requestedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    assignedTechnician: { type: String, default: '', maxlength: 150 },
    issueDescription: { type: String, required: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ['requested', 'approved', 'rejected', 'in_progress', 'resolved'],
      default: 'requested',
    },
    resolutionNotes: { type: String, default: '', maxlength: 1000 },
    requestedAt: { type: Date, default: Date.now },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const MaintenanceRequest: Model<IMaintenanceRequest> = model<IMaintenanceRequest>(
  'MaintenanceRequest',
  maintenanceRequestSchema,
);
