import { FilterQuery } from 'mongoose';
import { Asset } from '../models/Asset.model';
import { AssetAllocation } from '../models/AssetAllocation.model';
import { AssetBorrowing, IAssetBorrowing } from '../models/AssetBorrowing.model';
import { User } from '../models/User.model';
import { ApiError } from '../utils/ApiError';
import { PaginationParams } from '../utils/pagination';
import { nextSequence } from '../models/Counter.model';
import { notify } from './notification.service';
import { recordActivity } from './activityLog.service';
import { createApprovalRequest } from './approval.service';
import { withTransaction } from '../utils/withTransaction';
import { ROLE_NAMES } from '../constants/roles';
import { ApprovalRequest } from '../models/ApprovalRequest.model';

export async function listEligibleAssets(ownerId: string, search?: string) {
  const allocations = await AssetAllocation.find({ employee: ownerId, status: 'active' }).select('asset');
  const filter: FilterQuery<typeof Asset> = {
    _id: { $in: allocations.map((item) => item.asset) },
    isDeleted: false,
    status: 'allocated',
  };
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { assetTag: { $regex: search, $options: 'i' } },
      { serialNumber: { $regex: search, $options: 'i' } },
    ];
  }
  return Asset.find(filter).select('assetTag name serialNumber status currentAllocation');
}

function overlaps(start: Date, end: Date) {
  return {
    $or: [
      { startDate: { $lt: end }, endDate: { $gt: start } },
      { startDate: { $lte: start }, endDate: { $gte: end } },
    ],
  };
}

export async function listBorrowings(
  actorId: string,
  isAdmin: boolean,
  roleName: string,
  filters: { status?: string; search?: string },
  pagination: PaginationParams,
): Promise<{ items: IAssetBorrowing[]; total: number }> {
  await AssetBorrowing.updateMany(
    { status: 'active', endDate: { $lt: new Date() } },
    { $set: { status: 'overdue' } },
  );
  const staleHeadBorrowings = await AssetBorrowing.find({ status: 'awaiting_head' }).select('_id');
  if (staleHeadBorrowings.length) {
    const approvals = await ApprovalRequest.find({
      type: 'borrowing',
      sourceId: { $in: staleHeadBorrowings.map((item) => item._id) },
    }).select('sourceId status currentStage');
    for (const approval of approvals) {
      let status: 'awaiting_manager' | 'awaiting_handover' | null = null;
      if (approval.status === 'pending' && approval.currentStage === 'asset_manager') status = 'awaiting_manager';
      if (approval.status === 'approved' && approval.currentStage === 'complete') status = 'awaiting_handover';
      if (status) {
        await AssetBorrowing.updateOne({ _id: approval.sourceId, status: 'awaiting_head' }, { $set: { status } });
      }
    }
  }
  const filter: FilterQuery<IAssetBorrowing> = isAdmin ? {} : {};
  if (!isAdmin && roleName !== ROLE_NAMES.ASSET_MANAGER) {
    const visibility: FilterQuery<IAssetBorrowing>[] = [
      { borrower: actorId },
      { owner: actorId },
    ];
    if (roleName === ROLE_NAMES.DEPARTMENT_HEAD) {
      const actor = await User.findById(actorId).select('department');
      if (actor?.department) {
        const departmentUsers = await User.find({
          department: actor.department,
          isDeleted: false,
        }).select('_id');
        visibility.push({ borrower: { $in: departmentUsers.map((user) => user._id) } });
      }
    }
    filter.$or = visibility;
  }
  if (filters.status) filter.status = filters.status;
  if (filters.search) filter.requestNumber = { $regex: filters.search, $options: 'i' };
  const [items, total] = await Promise.all([
    AssetBorrowing.find(filter)
      .populate('asset', 'assetTag name status currentAllocation')
      .populate('owner borrower', 'firstName lastName email department')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    AssetBorrowing.countDocuments(filter),
  ]);
  return { items, total };
}

export async function processOverdueBorrowings(): Promise<void> {
  const due = await AssetBorrowing.find({
    status: 'active',
    endDate: { $lt: new Date() },
    overdueNotified: false,
  });
  for (const borrowing of due) {
    borrowing.status = 'overdue';
    borrowing.overdueNotified = true;
    await borrowing.save();
    await notify({
      recipient: borrowing.borrower,
      type: 'borrowing.overdue',
      title: 'Borrowed asset is overdue',
      message: `${borrowing.requestNumber} has passed its expected return date.`,
      relatedEntityType: 'AssetBorrowing',
      relatedEntityId: borrowing._id,
    });
    await notify({
      recipient: borrowing.owner,
      type: 'borrowing.overdue',
      title: 'Borrowed asset is overdue',
      message: `${borrowing.requestNumber} has passed its expected return date.`,
      relatedEntityType: 'AssetBorrowing',
      relatedEntityId: borrowing._id,
    });
  }
}

export async function createBorrowing(
  borrowerId: string,
  input: { ownerId: string; assetId: string; purpose: string; startDate: string; endDate: string; remarks?: string },
): Promise<IAssetBorrowing> {
  if (borrowerId === input.ownerId) throw ApiError.badRequest('You cannot borrow an asset from yourself');
  const startDate = new Date(input.startDate);
  const endDate = new Date(input.endDate);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || startDate >= endDate) {
    throw ApiError.badRequest('Invalid borrowing date range');
  }
  const asset = await Asset.findOne({ _id: input.assetId, isDeleted: false, status: 'allocated' });
  if (!asset?.currentAllocation) throw ApiError.badRequest('Only an allocated asset can be borrowed');
  const allocation = await AssetAllocation.findOne({ _id: asset.currentAllocation, status: 'active' });
  if (!allocation || allocation.employee.toString() !== input.ownerId) {
    throw ApiError.conflict('The selected asset is not currently held by that employee');
  }
  const owner = await User.findOne({ _id: input.ownerId, isDeleted: false, isActive: true, status: 'active' });
  if (!owner) throw ApiError.notFound('Asset owner not found');
  const conflict = await AssetBorrowing.findOne({
    asset: asset._id,
    status: { $in: ['awaiting_owner', 'awaiting_head', 'awaiting_manager', 'awaiting_handover', 'active', 'overdue'] },
    ...overlaps(startDate, endDate),
  });
  if (conflict) throw ApiError.conflict('This asset already has an overlapping borrowing request');
  const requestNumber = `AF-BOR-${String(await nextSequence('asset-borrowing')).padStart(6, '0')}`;
  const borrowing = await AssetBorrowing.create({
    requestNumber,
    asset: asset._id,
    owner: input.ownerId,
    borrower: borrowerId,
    purpose: input.purpose,
    remarks: input.remarks ?? '',
    startDate,
    endDate,
  });
  await notify({
    recipient: input.ownerId,
    type: 'borrowing.owner_review',
    title: 'Asset borrowing request',
    message: `${requestNumber} requests your consent to lend ${asset.name} (${asset.assetTag}).`,
    relatedEntityType: 'AssetBorrowing',
    relatedEntityId: borrowing._id,
  });
  await recordActivity({
    actor: borrowerId,
    action: 'borrowing.requested',
    targetType: 'AssetBorrowing',
    targetId: borrowing._id,
    metadata: { requestNumber, assetId: asset._id.toString(), ownerId: input.ownerId },
  });
  return borrowing;
}

export async function decideOwner(
  actorId: string,
  id: string,
  decision: 'approved' | 'rejected',
  remarks: string,
): Promise<IAssetBorrowing> {
  const borrowing = await AssetBorrowing.findById(id);
  if (!borrowing) throw ApiError.notFound('Borrowing request not found');
  if (borrowing.owner.toString() !== actorId) throw ApiError.forbidden('Only the asset owner can decide this request');
  if (borrowing.status !== 'awaiting_owner') throw ApiError.conflict('This borrowing request is no longer awaiting owner consent');
  if (decision === 'rejected' && !remarks.trim()) throw ApiError.badRequest('A rejection reason is required');
  borrowing.ownerDecision = decision;
  borrowing.ownerRemarks = remarks.trim();
  borrowing.status = decision === 'approved' ? 'awaiting_head' : 'rejected';
  await borrowing.save();
  if (decision === 'approved') {
    await createApprovalRequest({
      type: 'borrowing',
      sourceModel: 'AssetBorrowing',
      sourceId: borrowing._id.toString(),
      requesterId: borrowing.borrower.toString(),
    });
  }
  await notify({
    recipient: borrowing.borrower,
    type: `borrowing.owner_${decision}`,
    title: `Borrowing request ${decision}`,
    message: `The asset owner has ${decision} your borrowing request ${borrowing.requestNumber}.`,
    relatedEntityType: 'AssetBorrowing',
    relatedEntityId: borrowing._id,
  });
  return borrowing;
}

export async function cancelBorrowing(
  actorId: string,
  id: string,
  reason: string,
  isAdmin = false,
): Promise<IAssetBorrowing> {
  const borrowing = await AssetBorrowing.findById(id);
  if (!borrowing) throw ApiError.notFound('Borrowing request not found');
  if (!isAdmin && borrowing.borrower.toString() !== actorId && borrowing.owner.toString() !== actorId) {
    throw ApiError.forbidden('Only the borrower, asset owner, or Admin can cancel this request');
  }
  if (!['awaiting_owner', 'awaiting_head', 'awaiting_manager', 'awaiting_handover'].includes(borrowing.status)) {
    throw ApiError.conflict('Only pending borrowing requests can be cancelled');
  }
  if (!reason.trim()) throw ApiError.badRequest('A cancellation reason is required');

  await withTransaction(async (session) => {
    borrowing.status = 'cancelled';
    borrowing.cancelledAt = new Date();
    borrowing.cancellationReason = reason.trim();
    await borrowing.save({ session });
    await ApprovalRequest.updateOne(
      { type: 'borrowing', sourceId: borrowing._id },
      { $set: { status: 'cancelled', currentStage: null } },
      { session },
    );
  });
  await recordActivity({
    actor: actorId,
    action: 'borrowing.cancelled',
    targetType: 'AssetBorrowing',
    targetId: borrowing._id,
    metadata: { reason: reason.trim() },
  });
  return borrowing;
}

export async function confirmHandover(
  actorId: string,
  id: string,
  condition: 'good' | 'damaged',
): Promise<IAssetBorrowing> {
  const borrowing = await AssetBorrowing.findById(id);
  if (!borrowing) throw ApiError.notFound('Borrowing request not found');
  if (![borrowing.owner.toString(), borrowing.borrower.toString()].includes(actorId)) {
    throw ApiError.forbidden('Only the owner or borrower can confirm handover');
  }
  if (borrowing.status !== 'awaiting_handover') throw ApiError.conflict('Borrowing is not awaiting handover');
  const asset = await Asset.findOne({ _id: borrowing.asset, isDeleted: false, status: 'allocated' });
  if (!asset) throw ApiError.conflict('Asset is no longer available for handover');
  await withTransaction(async (session) => {
    if (actorId === borrowing.owner.toString()) borrowing.handoverConfirmedByOwner = true;
    if (actorId === borrowing.borrower.toString()) borrowing.handoverConfirmedByBorrower = true;
    borrowing.handoverCondition = condition;
    if (borrowing.handoverConfirmedByOwner && borrowing.handoverConfirmedByBorrower) {
      borrowing.status = 'active';
      borrowing.handoverAt = new Date();
    }
    await borrowing.save({ session });
  });
  const handoverCompleted = borrowing.handoverConfirmedByOwner && borrowing.handoverConfirmedByBorrower;
  await notify({
    recipient: actorId === borrowing.owner.toString() ? borrowing.borrower : borrowing.owner,
    type: 'borrowing.handover_confirmed',
    title: handoverCompleted ? 'Borrowing handover confirmed' : 'Handover confirmation received',
    message: handoverCompleted
      ? `${borrowing.requestNumber} is now active.`
      : `${borrowing.requestNumber} is waiting for the other party's handover confirmation.`,
    relatedEntityType: 'AssetBorrowing',
    relatedEntityId: borrowing._id,
  });
  return borrowing;
}

export async function returnBorrowing(
  actorId: string,
  id: string,
  condition: 'good' | 'damaged' | 'lost',
  remarks: string,
): Promise<IAssetBorrowing> {
  const borrowing = await AssetBorrowing.findById(id);
  if (!borrowing) throw ApiError.notFound('Borrowing request not found');
  if (borrowing.borrower.toString() !== actorId && borrowing.owner.toString() !== actorId) {
    throw ApiError.forbidden('Only the owner or borrower can record the return');
  }
  if (!['active', 'overdue', 'awaiting_return_confirmation'].includes(borrowing.status)) {
    throw ApiError.conflict('Borrowing is not active or awaiting return confirmation');
  }
  await withTransaction(async (session) => {
    if (actorId === borrowing.owner.toString()) borrowing.returnConfirmedByOwner = true;
    if (actorId === borrowing.borrower.toString()) borrowing.returnConfirmedByBorrower = true;
    borrowing.returnCondition = condition;
    borrowing.returnRemarks = remarks.trim();
    borrowing.status = 'awaiting_return_confirmation';
    if (borrowing.returnConfirmedByOwner && borrowing.returnConfirmedByBorrower) {
      borrowing.status = 'returned';
      borrowing.returnedAt = new Date();
      await Asset.findByIdAndUpdate(
        borrowing.asset,
        {
          status: condition === 'good' ? 'allocated' : condition === 'damaged' ? 'under_maintenance' : 'lost',
          updatedBy: actorId,
        },
        { session },
      );
    }
    await borrowing.save({ session });
  });
  await notify({
    recipient: actorId === borrowing.owner.toString() ? borrowing.borrower : borrowing.owner,
    type: 'borrowing.returned',
    title: borrowing.status === 'returned' ? 'Borrowed asset returned' : 'Return confirmation received',
    message: borrowing.status === 'returned'
      ? `${borrowing.requestNumber} has been returned.`
      : `${borrowing.requestNumber} is waiting for the other party's return confirmation.`,
    relatedEntityType: 'AssetBorrowing',
    relatedEntityId: borrowing._id,
  });
  await recordActivity({
    actor: actorId,
    action: 'borrowing.returned',
    targetType: 'AssetBorrowing',
    targetId: borrowing._id,
    metadata: { condition },
  });
  return borrowing;
}
