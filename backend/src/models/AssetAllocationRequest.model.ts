import { Document, Model, model, Schema, Types } from 'mongoose';

export interface IAssetAllocationRequest extends Document {
  _id: Types.ObjectId;
  asset: Types.ObjectId;
  employee: Types.ObjectId;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IAssetAllocationRequest>(
  {
    asset: { type: Schema.Types.ObjectId, ref: 'Asset', required: true, index: true },
    employee: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reason: { type: String, default: '', maxlength: 1000 },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'completed'], default: 'pending', index: true },
  },
  { timestamps: true },
);

schema.index({ asset: 1, employee: 1, status: 1 });

export const AssetAllocationRequest: Model<IAssetAllocationRequest> = model<IAssetAllocationRequest>(
  'AssetAllocationRequest',
  schema,
);
