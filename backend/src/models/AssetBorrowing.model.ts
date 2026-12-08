import { Document, Model, model, Schema, Types } from 'mongoose';

export type BorrowingStatus =
  | 'awaiting_owner'
  | 'awaiting_head'
  | 'awaiting_manager'
  | 'awaiting_handover'
  | 'active'
  | 'awaiting_return_confirmation'
  | 'rejected'
  | 'cancelled'
  | 'overdue'
  | 'returned'
  | 'closed';

export interface IAssetBorrowing extends Document {
  _id: Types.ObjectId;
  requestNumber: string;
  asset: Types.ObjectId;
  owner: Types.ObjectId;
  borrower: Types.ObjectId;
  purpose: string;
  remarks: string;
  startDate: Date;
  endDate: Date;
  status: BorrowingStatus;
  ownerDecision: 'pending' | 'approved' | 'rejected';
  ownerRemarks: string;
  handoverAt: Date | null;
  handoverConfirmedByOwner: boolean;
  handoverConfirmedByBorrower: boolean;
  returnedAt: Date | null;
  returnConfirmedByOwner: boolean;
  returnConfirmedByBorrower: boolean;
  cancelledAt: Date | null;
  cancellationReason: string;
  handoverCondition: 'good' | 'damaged' | null;
  returnCondition: 'good' | 'damaged' | 'lost' | null;
  returnRemarks: string;
  overdueNotified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const borrowingSchema = new Schema<IAssetBorrowing>(
  {
    requestNumber: { type: String, required: true, unique: true, index: true },
    asset: { type: Schema.Types.ObjectId, ref: 'Asset', required: true, index: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    borrower: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    purpose: { type: String, required: true, maxlength: 1000 },
    remarks: { type: String, default: '', maxlength: 1000 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ['awaiting_owner', 'awaiting_head', 'awaiting_manager', 'awaiting_handover', 'active', 'awaiting_return_confirmation', 'rejected', 'cancelled', 'overdue', 'returned', 'closed'],
      default: 'awaiting_owner',
      index: true,
    },
    ownerDecision: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    ownerRemarks: { type: String, default: '', maxlength: 1000 },
    handoverAt: { type: Date, default: null },
    handoverConfirmedByOwner: { type: Boolean, default: false },
    handoverConfirmedByBorrower: { type: Boolean, default: false },
    returnedAt: { type: Date, default: null },
    returnConfirmedByOwner: { type: Boolean, default: false },
    returnConfirmedByBorrower: { type: Boolean, default: false },
    cancelledAt: { type: Date, default: null },
    cancellationReason: { type: String, default: '', maxlength: 1000 },
    handoverCondition: { type: String, enum: ['good', 'damaged', null], default: null },
    returnCondition: { type: String, enum: ['good', 'damaged', 'lost', null], default: null },
    returnRemarks: { type: String, default: '', maxlength: 1000 },
    overdueNotified: { type: Boolean, default: false },
  },
  { timestamps: true },
);

borrowingSchema.index({ asset: 1, status: 1, startDate: 1, endDate: 1 });

export const AssetBorrowing: Model<IAssetBorrowing> = model<IAssetBorrowing>(
  'AssetBorrowing',
  borrowingSchema,
);
