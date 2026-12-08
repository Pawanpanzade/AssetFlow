import { Document, Model, model, Schema, Types } from 'mongoose';
import { ApprovalRequestType, ApprovalStageName } from './ApprovalRequest.model';

export type ApprovalHistoryAction =
  | 'submitted'
  | 'approved'
  | 'rejected'
  | 'reassigned'
  | 'escalated'
  | 'overridden';

export interface IApprovalHistory extends Document {
  _id: Types.ObjectId;
  request: Types.ObjectId;
  requestType: ApprovalRequestType;
  stage: ApprovalStageName | null;
  action: ApprovalHistoryAction;
  actor: Types.ObjectId;
  approver: Types.ObjectId | null;
  previousStatus: string | null;
  newStatus: string;
  remarks: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

const approvalHistorySchema = new Schema<IApprovalHistory>(
  {
    request: { type: Schema.Types.ObjectId, ref: 'ApprovalRequest', required: true, index: true },
    requestType: { type: String, required: true },
    stage: { type: String, enum: ['department_head', 'asset_manager', null], default: null },
    action: {
      type: String,
      enum: ['submitted', 'approved', 'rejected', 'reassigned', 'escalated', 'overridden'],
      required: true,
    },
    actor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    approver: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    previousStatus: { type: String, default: null },
    newStatus: { type: String, required: true },
    remarks: { type: String, default: '', maxlength: 1000 },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

approvalHistorySchema.index({ request: 1, createdAt: 1 });

export const ApprovalHistory: Model<IApprovalHistory> = model<IApprovalHistory>(
  'ApprovalHistory',
  approvalHistorySchema,
);
