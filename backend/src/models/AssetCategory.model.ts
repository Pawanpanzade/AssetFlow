import { Document, Model, model, Schema, Types } from 'mongoose';

export interface IAssetCategory extends Document {
  _id: Types.ObjectId;
  name: string;
  code: string;
  description: string;
  status: 'active' | 'inactive';
  isDeleted: boolean;
  createdBy: Types.ObjectId | null;
  updatedBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const assetCategorySchema = new Schema<IAssetCategory>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 20 },
    description: { type: String, default: '', trim: true, maxlength: 500 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    isDeleted: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

export const AssetCategory: Model<IAssetCategory> = model<IAssetCategory>(
  'AssetCategory',
  assetCategorySchema,
);
