import { Document, Model, model, Schema, Types } from 'mongoose';

export interface IResourceBooking extends Document {
  _id: Types.ObjectId;
  resource: Types.ObjectId;
  bookedBy: Types.ObjectId;
  department: Types.ObjectId | null;
  purpose: string;
  startTime: Date;
  endTime: Date;
  status: 'pending' | 'confirmed' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
}

const resourceBookingSchema = new Schema<IResourceBooking>(
  {
    resource: { type: Schema.Types.ObjectId, ref: 'Resource', required: true },
    bookedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    department: { type: Schema.Types.ObjectId, ref: 'Department', default: null },
    purpose: { type: String, default: '', maxlength: 300 },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    status: { type: String, enum: ['pending', 'confirmed', 'cancelled'], default: 'pending' },
  },
  { timestamps: true },
);

resourceBookingSchema.index({ resource: 1, startTime: 1, endTime: 1 });

export const ResourceBooking: Model<IResourceBooking> = model<IResourceBooking>(
  'ResourceBooking',
  resourceBookingSchema,
);
