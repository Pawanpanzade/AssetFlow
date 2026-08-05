import { Document, Model, model, Schema, Types } from 'mongoose';

export interface IAssetReturn extends Document {
  _id: Types.ObjectId;
  asset: Types.ObjectId;
  employee: Types.ObjectId;
  allocation: Types.ObjectId;
  requestedBy: Types.ObjectId;
  approvedBy: Types.ObjectId | null;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  reason: string;
  condition: 'good' | 'damaged' | 'lost' | null;
  requestedAt: Date;
  decidedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const assetReturnSchema = new Schema<IAssetReturn>(
  {
    asset: { type: Schema.Types.ObjectId, ref: 'Asset', required: true },
    employee: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    allocation: { type: Schema.Types.ObjectId, ref: 'AssetAllocation', required: true },
    requestedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'completed'], default: 'pending' },
    reason: { type: String, default: '', maxlength: 500 },
    condition: { type: String, enum: ['good', 'damaged', 'lost', null], default: null },
    requestedAt: { type: Date, default: Date.now },
    decidedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const AssetReturn: Model<IAssetReturn> = model<IAssetReturn>('AssetReturn', assetReturnSchema);
