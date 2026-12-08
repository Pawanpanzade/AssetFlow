import { Document, Model, model, Schema, Types } from 'mongoose';

export type ApprovalRequestType =
  | 'allocation'
  | 'transfer'
  | 'maintenance'
  | 'return'
  | 'booking'
  | 'borrowing';
export type ApprovalStageName = 'department_head' | 'asset_manager';
export type ApprovalStageStatus = 'pending' | 'approved' | 'rejected' | 'overridden';

export interface IApprovalStage {
  name: ApprovalStageName;
  approver: Types.ObjectId | null;
  status: ApprovalStageStatus;
  remarks: string;
  decidedAt: Date | null;
  assignedAt: Date | null;
}

export interface IApprovalRequest extends Document {
  _id: Types.ObjectId;
  requestNumber: string;
  type: ApprovalRequestType;
  sourceModel: string;
  sourceId: Types.ObjectId;
  requester: Types.ObjectId;
  department: Types.ObjectId | null;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'escalated';
  currentStage: ApprovalStageName | 'complete' | null;
  stages: IApprovalStage[];
  createdAt: Date;
  updatedAt: Date;
}

const approvalStageSchema = new Schema<IApprovalStage>(
  {
    name: { type: String, enum: ['department_head', 'asset_manager'], required: true },
    approver: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'overridden'],
      default: 'pending',
    },
    remarks: { type: String, default: '', maxlength: 1000 },
    decidedAt: { type: Date, default: null },
    assignedAt: { type: Date, default: null },
  },
  { _id: false },
);

const approvalRequestSchema = new Schema<IApprovalRequest>(
  {
    requestNumber: { type: String, required: true, unique: true, index: true },
    type: {
      type: String,
      enum: ['allocation', 'transfer', 'maintenance', 'return', 'booking', 'borrowing'],
      required: true,
    },
    sourceModel: { type: String, required: true },
    sourceId: { type: Schema.Types.ObjectId, required: true },
    requester: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    department: { type: Schema.Types.ObjectId, ref: 'Department', default: null, index: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'cancelled', 'escalated'],
      default: 'pending',
      index: true,
    },
    currentStage: {
      type: String,
      enum: ['department_head', 'asset_manager', 'complete', null],
      default: 'department_head',
    },
    stages: { type: [approvalStageSchema], required: true },
  },
  { timestamps: true },
);

approvalRequestSchema.index({ type: 1, sourceId: 1 }, { unique: true });
approvalRequestSchema.index({ 'stages.approver': 1, status: 1 });

export const ApprovalRequest: Model<IApprovalRequest> = model<IApprovalRequest>(
  'ApprovalRequest',
  approvalRequestSchema,
);
