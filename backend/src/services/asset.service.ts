import QRCode from 'qrcode';
import { FilterQuery } from 'mongoose';
import { Asset, ASSET_STATUSES, AssetStatus, IAsset } from '../models/Asset.model';
import { nextSequence } from '../models/Counter.model';
import { ApiError } from '../utils/ApiError';
import { PaginationParams } from '../utils/pagination';

export async function generateAssetTag(): Promise<string> {
  const seq = await nextSequence('asset_tag');
  return `AF-${String(seq).padStart(6, '0')}`;
}

async function generateQrCode(assetTag: string): Promise<string> {
  return QRCode.toDataURL(assetTag);
}

export async function listAssets(
  filters: { search?: string; status?: string; category?: string; department?: string },
  pagination: PaginationParams,
): Promise<{ items: IAsset[]; total: number }> {
  const filter: FilterQuery<IAsset> = { isDeleted: false };
  if (filters.search) {
    filter.$or = [
      { name: { $regex: filters.search, $options: 'i' } },
      { assetTag: { $regex: filters.search, $options: 'i' } },
      { serialNumber: { $regex: filters.search, $options: 'i' } },
    ];
  }
  if (filters.status) filter.status = filters.status;
  if (filters.category) filter.category = filters.category;
  if (filters.department) filter.department = filters.department;

  const [items, total] = await Promise.all([
    Asset.find(filter)
      .populate('category', 'name code')
      .populate('department', 'name code')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    Asset.countDocuments(filter),
  ]);
  return { items, total };
}

export async function getAsset(id: string): Promise<IAsset> {
  const asset = await Asset.findOne({ _id: id, isDeleted: false })
    .populate('category', 'name code')
    .populate('department', 'name code')
    .populate({
      path: 'currentAllocation',
      populate: { path: 'employee', select: 'firstName lastName email' },
    });
  if (!asset) {
    throw ApiError.notFound('Asset not found');
  }
  return asset;
}

export async function createAsset(
  actorId: string,
  input: {
    name: string;
    category: string;
    serialNumber: string;
    description?: string;
    department?: string | null;
    purchaseDate?: string;
    purchaseCost?: number;
    warrantyExpiryDate?: string;
  },
): Promise<IAsset> {
  const existing = await Asset.findOne({ serialNumber: input.serialNumber, isDeleted: false });
  if (existing) {
    throw ApiError.conflict('An asset with this serial number already exists');
  }

  const assetTag = await generateAssetTag();
  const qrCodeDataUrl = await generateQrCode(assetTag);

  return Asset.create({
    assetTag,
    name: input.name,
    category: input.category,
    serialNumber: input.serialNumber,
    description: input.description ?? '',
    department: input.department ?? null,
    purchaseDate: input.purchaseDate ? new Date(input.purchaseDate) : null,
    purchaseCost: input.purchaseCost ?? null,
    warrantyExpiryDate: input.warrantyExpiryDate ? new Date(input.warrantyExpiryDate) : null,
    qrCodeDataUrl,
    createdBy: actorId,
    updatedBy: actorId,
  });
}

export async function updateAsset(
  actorId: string,
  id: string,
  input: {
    name?: string;
    category?: string;
    description?: string;
    department?: string | null;
    purchaseDate?: string;
    purchaseCost?: number;
    warrantyExpiryDate?: string;
    status?: AssetStatus;
  },
): Promise<IAsset> {
  const asset = await Asset.findOne({ _id: id, isDeleted: false });
  if (!asset) {
    throw ApiError.notFound('Asset not found');
  }

  if (asset.status === 'disposed' && input.status !== undefined && input.status !== 'disposed') {
    throw ApiError.badRequest('Disposed assets cannot be reactivated');
  }

  if (input.name !== undefined) asset.name = input.name;
  if (input.category !== undefined) asset.category = input.category as unknown as typeof asset.category;
  if (input.description !== undefined) asset.description = input.description;
  if (input.department !== undefined) asset.department = input.department as unknown as typeof asset.department;
  if (input.purchaseDate !== undefined) asset.purchaseDate = new Date(input.purchaseDate);
  if (input.purchaseCost !== undefined) asset.purchaseCost = input.purchaseCost;
  if (input.warrantyExpiryDate !== undefined) asset.warrantyExpiryDate = new Date(input.warrantyExpiryDate);
  if (input.status !== undefined) {
    if (['allocated', 'reserved'].includes(input.status)) {
      throw ApiError.badRequest(
        'Allocated/Reserved status is managed automatically by Allocation and Booking modules',
      );
    }
    asset.status = input.status;
  }
  asset.updatedBy = actorId as unknown as typeof asset.updatedBy;

  await asset.save();
  return asset;
}

export async function deleteAsset(id: string): Promise<void> {
  const asset = await Asset.findOne({ _id: id, isDeleted: false });
  if (!asset) {
    throw ApiError.notFound('Asset not found');
  }
  if (asset.status === 'allocated' || asset.status === 'reserved') {
    throw ApiError.badRequest('Cannot delete an asset that is currently allocated or reserved');
  }
  asset.isDeleted = true;
  await asset.save();
}

export interface CsvAssetRow {
  name: string;
  categoryCode: string;
  serialNumber: string;
  description?: string;
  purchaseCost?: string;
}

export interface CsvImportResult {
  totalRows: number;
  successCount: number;
  failedCount: number;
  errors: { row: number; serialNumber: string; reason: string }[];
}

export async function bulkImportAssets(
  actorId: string,
  rows: CsvAssetRow[],
  categoryCodeToId: Map<string, string>,
): Promise<CsvImportResult> {
  const result: CsvImportResult = { totalRows: rows.length, successCount: 0, failedCount: 0, errors: [] };

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    const rowNum = i + 2;

    try {
      if (!row.name || !row.serialNumber || !row.categoryCode) {
        throw new Error('Missing required field(s): name, serialNumber, categoryCode');
      }

      const categoryId = categoryCodeToId.get(row.categoryCode.toUpperCase());
      if (!categoryId) {
        throw new Error(`Unknown category code: ${row.categoryCode}`);
      }

      const existing = await Asset.findOne({ serialNumber: row.serialNumber, isDeleted: false });
      if (existing) {
        throw new Error('Duplicate serial number');
      }

      const assetTag = await generateAssetTag();
      const qrCodeDataUrl = await generateQrCode(assetTag);

      await Asset.create({
        assetTag,
        name: row.name,
        category: categoryId,
        serialNumber: row.serialNumber,
        description: row.description ?? '',
        purchaseCost: row.purchaseCost ? Number(row.purchaseCost) : null,
        qrCodeDataUrl,
        createdBy: actorId,
        updatedBy: actorId,
      });

      result.successCount += 1;
    } catch (err) {
      result.failedCount += 1;
      result.errors.push({
        row: rowNum,
        serialNumber: row.serialNumber ?? '',
        reason: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }

  return result;
}

export { ASSET_STATUSES };
