import { Document, Model, model, Schema, Types } from 'mongoose';

export interface IAssetAllocation extends Document {
  _id: Types.ObjectId;
  asset: Types.ObjectId;
  employee: Types.ObjectId;
  allocatedBy: Types.ObjectId;
  allocatedAt: Date;
  returnedAt: Date | null;
  status: 'active' | 'returned';
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

const assetAllocationSchema = new Schema<IAssetAllocation>(
  {
    asset: { type: Schema.Types.ObjectId, ref: 'Asset', required: true },
    employee: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    allocatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    allocatedAt: { type: Date, default: Date.now },
    returnedAt: { type: Date, default: null },
    status: { type: String, enum: ['active', 'returned'], default: 'active' },
    notes: { type: String, default: '', maxlength: 500 },
  },
  { timestamps: true },
);

assetAllocationSchema.index({ asset: 1, status: 1 });
assetAllocationSchema.index({ employee: 1, status: 1 });

export const AssetAllocation: Model<IAssetAllocation> = model<IAssetAllocation>(
  'AssetAllocation',
  assetAllocationSchema,
);
