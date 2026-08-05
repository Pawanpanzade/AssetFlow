import { FilterQuery } from 'mongoose';
import { Asset } from '../models/Asset.model';
import { AssetAllocation, IAssetAllocation } from '../models/AssetAllocation.model';
import { ApiError } from '../utils/ApiError';
import { PaginationParams } from '../utils/pagination';
import { recordActivity } from './activityLog.service';
import { notify } from './notification.service';

export async function listAllocations(
  filters: { employee?: string; asset?: string; status?: string },
  pagination: PaginationParams,
): Promise<{ items: IAssetAllocation[]; total: number }> {
  const filter: FilterQuery<IAssetAllocation> = {};
  if (filters.employee) filter.employee = filters.employee;
  if (filters.asset) filter.asset = filters.asset;
  if (filters.status) filter.status = filters.status;

  const [items, total] = await Promise.all([
    AssetAllocation.find(filter)
      .populate('asset', 'assetTag name status')
      .populate('employee', 'firstName lastName email')
      .populate('allocatedBy', 'firstName lastName')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    AssetAllocation.countDocuments(filter),
  ]);
  return { items, total };
}

export async function listMyAllocations(employeeId: string): Promise<IAssetAllocation[]> {
  return AssetAllocation.find({ employee: employeeId, status: 'active' })
    .populate('asset', 'assetTag name status')
    .sort({ allocatedAt: -1 });
}

export async function getAllocation(id: string): Promise<IAssetAllocation> {
  const allocation = await AssetAllocation.findById(id)
    .populate('asset', 'assetTag name status')
    .populate('employee', 'firstName lastName email')
    .populate('allocatedBy', 'firstName lastName');
  if (!allocation) {
    throw ApiError.notFound('Allocation not found');
  }
  return allocation;
}

export async function allocateAsset(
  actorId: string,
  input: { assetId: string; employeeId: string; notes?: string },
): Promise<IAssetAllocation> {
  const asset = await Asset.findOne({ _id: input.assetId, isDeleted: false });
  if (!asset) {
    throw ApiError.notFound('Asset not found');
  }
  if (asset.status !== 'available') {
    throw ApiError.conflict(
      `Asset is currently '${asset.status}' and cannot be allocated. Use a transfer request instead if it is already allocated.`,
    );
  }

  const allocation = await AssetAllocation.create({
    asset: asset._id,
    employee: input.employeeId,
    allocatedBy: actorId,
    notes: input.notes ?? '',
  });

  asset.status = 'allocated';
  asset.currentAllocation = allocation._id;
  asset.updatedBy = actorId as unknown as typeof asset.updatedBy;
  await asset.save();

  await recordActivity({
    actor: actorId,
    action: 'allocation.created',
    targetType: 'Asset',
    targetId: asset._id,
    metadata: { employeeId: input.employeeId },
  });

  await notify({
    recipient: input.employeeId,
    type: 'asset.allocated',
    title: 'New asset allocated to you',
    message: `${asset.name} (${asset.assetTag}) has been allocated to you.`,
    relatedEntityType: 'Asset',
    relatedEntityId: asset._id,
  });

  return allocation;
}
