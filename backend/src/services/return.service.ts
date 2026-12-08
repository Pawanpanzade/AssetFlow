import { FilterQuery } from 'mongoose';
import { Asset, AssetStatus } from '../models/Asset.model';
import { AssetAllocation } from '../models/AssetAllocation.model';
import { AssetReturn, IAssetReturn } from '../models/AssetReturn.model';
import { ApiError } from '../utils/ApiError';
import { PaginationParams } from '../utils/pagination';
import { recordActivity } from './activityLog.service';
import { notify } from './notification.service';
import { createApprovalRequest } from './approval.service';
import { ApprovalRequest } from '../models/ApprovalRequest.model';

export async function listReturns(
  filters: { status?: string },
  pagination: PaginationParams,
): Promise<{ items: IAssetReturn[]; total: number }> {
  const filter: FilterQuery<IAssetReturn> = {};
  if (filters.status) filter.status = filters.status;

  const [items, total] = await Promise.all([
    AssetReturn.find(filter)
      .populate('asset', 'assetTag name')
      .populate('employee', 'firstName lastName')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    AssetReturn.countDocuments(filter),
  ]);
  return { items, total };
}

export async function requestReturn(
  actorId: string,
  input: { assetId: string; reason?: string },
): Promise<IAssetReturn> {
  const asset = await Asset.findOne({ _id: input.assetId, isDeleted: false });
  if (!asset || asset.status !== 'allocated') {
    throw ApiError.badRequest('Only currently allocated assets can be returned');
  }

  const allocation = await AssetAllocation.findOne({
    asset: asset._id,
    employee: actorId,
    status: 'active',
  });
  if (!allocation) {
    throw ApiError.forbidden('You can only return assets allocated to you');
  }

  const existingPending = await AssetReturn.findOne({ asset: asset._id, status: 'pending' });
  if (existingPending) {
    throw ApiError.conflict('A pending return request already exists for this asset');
  }

  const assetReturn = await AssetReturn.create({
    asset: asset._id,
    employee: actorId,
    allocation: allocation._id,
    requestedBy: actorId,
    reason: input.reason ?? '',
  });
  await createApprovalRequest({
    type: 'return',
    sourceModel: 'AssetReturn',
    sourceId: assetReturn._id.toString(),
    requesterId: actorId,
  });
  return assetReturn;
}

export async function decideReturn(
  actorId: string,
  returnId: string,
  decision: 'approved' | 'rejected',
  condition?: 'good' | 'damaged' | 'lost',
): Promise<IAssetReturn> {
  const assetReturn = await AssetReturn.findById(returnId);
  if (!assetReturn) {
    throw ApiError.notFound('Return request not found');
  }
  if (assetReturn.status !== 'pending') {
    throw ApiError.conflict('This return request has already been decided');
  }
  const approval = await ApprovalRequest.findOne({ type: 'return', sourceId: assetReturn._id, status: 'pending' });
  if (approval) {
    throw ApiError.conflict('This return must be decided through the approval workflow');
  }

  assetReturn.approvedBy = actorId as unknown as typeof assetReturn.approvedBy;
  assetReturn.decidedAt = new Date();

  if (decision === 'rejected') {
    assetReturn.status = 'rejected';
    await assetReturn.save();
    return assetReturn;
  }

  assetReturn.condition = condition ?? 'good';
  assetReturn.status = 'completed';
  await assetReturn.save();

  await AssetAllocation.findByIdAndUpdate(assetReturn.allocation, {
    status: 'returned',
    returnedAt: new Date(),
  });

  const nextStatus: AssetStatus =
    assetReturn.condition === 'damaged'
      ? 'under_maintenance'
      : assetReturn.condition === 'lost'
        ? 'lost'
        : 'available';

  await Asset.findByIdAndUpdate(assetReturn.asset, {
    status: nextStatus,
    currentAllocation: null,
    updatedBy: actorId,
  });

  await recordActivity({
    actor: actorId,
    action: 'return.completed',
    targetType: 'Asset',
    targetId: assetReturn.asset,
    metadata: { condition: assetReturn.condition },
  });

  await notify({
    recipient: assetReturn.employee,
    type: 'return.completed',
    title: 'Asset return processed',
    message: 'Your asset return has been processed.',
    relatedEntityType: 'Asset',
    relatedEntityId: assetReturn.asset,
  });

  return assetReturn;
}
