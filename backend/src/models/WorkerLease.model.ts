import { Schema, model, InferSchemaType } from 'mongoose';

const workerLeaseSchema = new Schema(
  {
    name: { type: String, required: true, unique: true },
    leaseUntil: { type: Date, required: true },
  },
  { timestamps: true },
);

export type IWorkerLease = InferSchemaType<typeof workerLeaseSchema>;
export const WorkerLease = model<IWorkerLease>('WorkerLease', workerLeaseSchema);
