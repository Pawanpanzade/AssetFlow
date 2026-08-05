import { Document, Model, model, Schema, Types } from 'mongoose';

export interface ICsvImportHistory extends Document {
  _id: Types.ObjectId;
  fileName: string;
  importedBy: Types.ObjectId;
  totalRows: number;
  successCount: number;
  failedCount: number;
  importErrors: { row: number; serialNumber: string; reason: string }[];
  createdAt: Date;
}

const csvImportHistorySchema = new Schema<ICsvImportHistory>(
  {
    fileName: { type: String, required: true },
    importedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    totalRows: { type: Number, required: true },
    successCount: { type: Number, required: true },
    failedCount: { type: Number, required: true },
    importErrors: [
      {
        row: Number,
        serialNumber: String,
        reason: String,
      },
    ],
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const CsvImportHistory: Model<ICsvImportHistory> = model<ICsvImportHistory>(
  'CsvImportHistory',
  csvImportHistorySchema,
);
