import { Document, Model, model, Schema, Types } from 'mongoose';

export const ASSET_STATUSES = [
  'available',
  'allocated',
  'reserved',
  'under_maintenance',
  'lost',
  'retired',
  'disposed',
] as const;

export type AssetStatus = (typeof ASSET_STATUSES)[number];

export interface IAsset extends Document {
  _id: Types.ObjectId;
  assetTag: string;
  name: string;
  category: Types.ObjectId;
  serialNumber: string;
  description: string;
  department: Types.ObjectId | null;
  purchaseDate: Date | null;
  purchaseCost: number | null;
  warrantyExpiryDate: Date | null;
  status: AssetStatus;
  currentAllocation: Types.ObjectId | null;
  qrCodeDataUrl: string | null;
  isDeleted: boolean;
  createdBy: Types.ObjectId | null;
  updatedBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const assetSchema = new Schema<IAsset>(
  {
    assetTag: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 150 },
    category: { type: Schema.Types.ObjectId, ref: 'AssetCategory', required: true },
    serialNumber: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: '', trim: true, maxlength: 1000 },
    department: { type: Schema.Types.ObjectId, ref: 'Department', default: null },
    purchaseDate: { type: Date, default: null },
    purchaseCost: { type: Number, default: null },
    warrantyExpiryDate: { type: Date, default: null },
    status: { type: String, enum: ASSET_STATUSES, default: 'available' },
    currentAllocation: { type: Schema.Types.ObjectId, ref: 'AssetAllocation', default: null },
    qrCodeDataUrl: { type: String, default: null },
    isDeleted: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

assetSchema.index({ name: 'text', assetTag: 'text', serialNumber: 'text' });

export const Asset: Model<IAsset> = model<IAsset>('Asset', assetSchema);
