import { FilterQuery } from 'mongoose';
import { Asset } from '../models/Asset.model';
import { AssetAllocation, IAssetAllocation } from '../models/AssetAllocation.model';
import { ApiError } from '../utils/ApiError';
import { PaginationParams } from '../utils/pagination';
import { recordActivity } from './activityLog.service';
import { notify } from './notification.service';
import { AssetAllocationRequest, IAssetAllocationRequest } from '../models/AssetAllocationRequest.model';
import { createApprovalRequest } from './approval.service';
import { withTransaction } from '../utils/withTransaction';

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

  const allocation = await withTransaction(async (session) => {
    const lockedAsset = await Asset.findOneAndUpdate(
      { _id: asset._id, isDeleted: false, status: 'available' },
      { $set: { status: 'reserved', updatedBy: actorId } },
      { new: true, session },
    );
    if (!lockedAsset) throw ApiError.conflict('Asset became unavailable before allocation');
    const [created] = await AssetAllocation.create([{
      asset: lockedAsset._id,
      employee: input.employeeId,
      allocatedBy: actorId,
      notes: input.notes ?? '',
    }], { session });
    lockedAsset.status = 'allocated';
    lockedAsset.currentAllocation = created._id;
    await lockedAsset.save({ session });
    return created;
  });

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

export async function requestAllocation(
  employeeId: string,
  input: { assetId: string; reason?: string },
): Promise<IAssetAllocationRequest> {
  const asset = await Asset.findOne({ _id: input.assetId, isDeleted: false, status: 'available' });
  if (!asset) throw ApiError.badRequest('Only available assets can be requested');
  const existing = await AssetAllocationRequest.findOne({
    asset: asset._id,
    employee: employeeId,
    status: 'pending',
  });
  if (existing) throw ApiError.conflict('You already have a pending request for this asset');
  const request = await AssetAllocationRequest.create({
    asset: asset._id,
    employee: employeeId,
    reason: input.reason ?? '',
  });
  await createApprovalRequest({
    type: 'allocation',
    sourceModel: 'AssetAllocationRequest',
    sourceId: request._id.toString(),
    requesterId: employeeId,
  });
  return request;
}
