import { FilterQuery } from 'mongoose';
import { Asset } from '../models/Asset.model';
import { AssetAllocation } from '../models/AssetAllocation.model';
import { ITransferRequest, TransferRequest } from '../models/TransferRequest.model';
import { ApiError } from '../utils/ApiError';
import { PaginationParams } from '../utils/pagination';
import { recordActivity } from './activityLog.service';
import { notify } from './notification.service';
import { createApprovalRequest } from './approval.service';
import { ApprovalRequest } from '../models/ApprovalRequest.model';

export async function listTransfers(
  filters: { status?: string; asset?: string },
  pagination: PaginationParams,
): Promise<{ items: ITransferRequest[]; total: number }> {
  const filter: FilterQuery<ITransferRequest> = {};
  if (filters.status) filter.status = filters.status;
  if (filters.asset) filter.asset = filters.asset;

  const [items, total] = await Promise.all([
    TransferRequest.find(filter)
      .populate('asset', 'assetTag name')
      .populate('fromEmployee', 'firstName lastName')
      .populate('toEmployee', 'firstName lastName')
      .populate('requestedBy', 'firstName lastName')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    TransferRequest.countDocuments(filter),
  ]);
  return { items, total };
}

export async function requestTransfer(
  actorId: string,
  input: { assetId: string; toEmployeeId: string; reason?: string },
): Promise<ITransferRequest> {
  const asset = await Asset.findOne({ _id: input.assetId, isDeleted: false });
  if (!asset) {
    throw ApiError.notFound('Asset not found');
  }
  if (asset.status !== 'allocated' || !asset.currentAllocation) {
    throw ApiError.badRequest('Only currently allocated assets can be transferred');
  }

  const allocation = await AssetAllocation.findById(asset.currentAllocation);
  if (!allocation) {
    throw ApiError.internal('Active allocation record missing for allocated asset');
  }

  if (allocation.employee.toString() === input.toEmployeeId) {
    throw ApiError.badRequest('Asset is already allocated to this employee');
  }

  const existingPending = await TransferRequest.findOne({ asset: asset._id, status: 'pending' });
  if (existingPending) {
    throw ApiError.conflict('A pending transfer request already exists for this asset');
  }

  const transfer = await TransferRequest.create({
    asset: asset._id,
    fromEmployee: allocation.employee,
    toEmployee: input.toEmployeeId,
    requestedBy: actorId,
    reason: input.reason ?? '',
  });
  await createApprovalRequest({
    type: 'transfer',
    sourceModel: 'TransferRequest',
    sourceId: transfer._id.toString(),
    requesterId: actorId,
  });

  await recordActivity({
    actor: actorId,
    action: 'transfer.requested',
    targetType: 'Asset',
    targetId: asset._id,
    metadata: { transferId: transfer._id.toString() },
  });

  return transfer;
}

export async function decideTransfer(
  actorId: string,
  transferId: string,
  decision: 'approved' | 'rejected',
  notes?: string,
): Promise<ITransferRequest> {
  const transfer = await TransferRequest.findById(transferId);
  if (!transfer) {
    throw ApiError.notFound('Transfer request not found');
  }
  if (transfer.status !== 'pending') {
    throw ApiError.conflict('This transfer request has already been decided');
  }
  const approval = await ApprovalRequest.findOne({ type: 'transfer', sourceId: transfer._id, status: 'pending' });
  if (approval) {
    throw ApiError.conflict('This transfer must be decided through the approval workflow');
  }

  transfer.approvedBy = actorId as unknown as typeof transfer.approvedBy;
  transfer.decisionNotes = notes ?? '';
  transfer.decidedAt = new Date();

  if (decision === 'rejected') {
    transfer.status = 'rejected';
    await transfer.save();
    await notify({
      recipient: transfer.requestedBy,
      type: 'transfer.rejected',
      title: 'Transfer request rejected',
      message: 'Your asset transfer request was rejected.',
      relatedEntityType: 'TransferRequest',
      relatedEntityId: transfer._id,
    });
    return transfer;
  }

  const asset = await Asset.findById(transfer.asset);
  if (!asset || asset.status !== 'allocated' || !asset.currentAllocation) {
    throw ApiError.conflict('Asset is no longer in an allocated state');
  }

  await AssetAllocation.findByIdAndUpdate(asset.currentAllocation, {
    status: 'returned',
    returnedAt: new Date(),
  });

  const newAllocation = await AssetAllocation.create({
    asset: asset._id,
    employee: transfer.toEmployee,
    allocatedBy: actorId,
    notes: `Transferred via request ${transfer._id.toString()}`,
  });

  asset.currentAllocation = newAllocation._id;
  asset.updatedBy = actorId as unknown as typeof asset.updatedBy;
  await asset.save();

  transfer.status = 'completed';
  await transfer.save();

  await recordActivity({
    actor: actorId,
    action: 'transfer.completed',
    targetType: 'Asset',
    targetId: asset._id,
    metadata: { transferId: transfer._id.toString() },
  });

  await notify({
    recipient: transfer.toEmployee,
    type: 'transfer.completed',
    title: 'Asset transferred to you',
    message: `${asset.name} (${asset.assetTag}) has been transferred to you.`,
    relatedEntityType: 'Asset',
    relatedEntityId: asset._id,
  });

  return transfer;
}
