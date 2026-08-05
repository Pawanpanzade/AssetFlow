import { Document, Model, model, Schema, Types } from 'mongoose';

export interface IResource extends Document {
  _id: Types.ObjectId;
  name: string;
  type: 'meeting_room' | 'vehicle' | 'projector' | 'other';
  location: string;
  capacity: number | null;
  status: 'available' | 'inactive';
  isDeleted: boolean;
  createdBy: Types.ObjectId | null;
  updatedBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const resourceSchema = new Schema<IResource>(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    type: { type: String, enum: ['meeting_room', 'vehicle', 'projector', 'other'], required: true },
    location: { type: String, default: '', trim: true, maxlength: 200 },
    capacity: { type: Number, default: null },
    status: { type: String, enum: ['available', 'inactive'], default: 'available' },
    isDeleted: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

export const Resource: Model<IResource> = model<IResource>('Resource', resourceSchema);
