import { ClientSession, FilterQuery, Types } from 'mongoose';
import { Department } from '../models/Department.model';
import {
  ApprovalRequest,
  ApprovalRequestType,
  ApprovalStageName,
  IApprovalRequest,
} from '../models/ApprovalRequest.model';
import { ApprovalHistory, ApprovalHistoryAction } from '../models/ApprovalHistory.model';
import { Role } from '../models/Role.model';
import { User } from '../models/User.model';
import { ROLE_NAMES } from '../constants/roles';
import { ApiError } from '../utils/ApiError';
import { PaginationParams } from '../utils/pagination';
import { nextSequence } from '../models/Counter.model';
import { notify } from './notification.service';
import { recordActivity } from './activityLog.service';
import { AssetBorrowing } from '../models/AssetBorrowing.model';
import { ResourceBooking } from '../models/ResourceBooking.model';
import { MaintenanceRequest } from '../models/MaintenanceRequest.model';
import { AssetReturn } from '../models/AssetReturn.model';
import { TransferRequest } from '../models/TransferRequest.model';
import { Asset } from '../models/Asset.model';
import { AssetAllocation } from '../models/AssetAllocation.model';
import { AssetAllocationRequest } from '../models/AssetAllocationRequest.model';
import { withTransaction } from '../utils/withTransaction';

async function completeLinkedRequest(request: IApprovalRequest, actorId: string, session: ClientSession): Promise<void> {
  if (request.type === 'allocation') {
    const allocationRequest = await AssetAllocationRequest.findById(request.sourceId).session(session);
    if (allocationRequest) {
      const asset = await Asset.findOne({ _id: allocationRequest.asset, isDeleted: false, status: 'available' }).session(session);
      if (!asset) throw ApiError.conflict('Asset is no longer available for allocation');
      const [allocation] = await AssetAllocation.create([{
        asset: asset._id,
        employee: allocationRequest.employee,
        allocatedBy: actorId,
        notes: `Allocated via request ${allocationRequest._id.toString()}`,
      }], { session });
      asset.status = 'allocated';
      asset.currentAllocation = allocation._id;
      asset.updatedBy = actorId as unknown as typeof asset.updatedBy;
      await asset.save({ session });
      allocationRequest.status = 'completed';
      await allocationRequest.save({ session });
    }
  }
  if (request.type === 'booking') {
    await ResourceBooking.findByIdAndUpdate(request.sourceId, { status: 'confirmed' }, { session });
  }
  if (request.type === 'maintenance') {
    const maintenance = await MaintenanceRequest.findByIdAndUpdate(
      request.sourceId,
      { status: 'approved', approvedBy: actorId },
      { new: true, session },
    );
    if (maintenance) {
      await Asset.findByIdAndUpdate(maintenance.asset, { status: 'under_maintenance', updatedBy: actorId }, { session });
    }
  }
  if (request.type === 'return') {
    const assetReturn = await AssetReturn.findByIdAndUpdate(
      request.sourceId,
      { status: 'approved', approvedBy: actorId, decidedAt: new Date() },
      { new: true, session },
    );
    if (assetReturn) {
      await AssetAllocation.findByIdAndUpdate(assetReturn.allocation, {
        status: 'returned',
        returnedAt: new Date(),
      }, { session });
      await Asset.findByIdAndUpdate(assetReturn.asset, {
        status: assetReturn.condition === 'damaged' ? 'under_maintenance' : 'available',
        currentAllocation: null,
        updatedBy: actorId,
      }, { session });
    }
  }
  if (request.type === 'transfer') {
    const transfer = await TransferRequest.findById(request.sourceId).session(session);
    if (transfer) {
      const asset = await Asset.findById(transfer.asset).session(session);
      if (asset?.currentAllocation) {
        await AssetAllocation.findByIdAndUpdate(asset.currentAllocation, {
          status: 'returned',
          returnedAt: new Date(),
        }, { session });
        const [allocation] = await AssetAllocation.create([{
          asset: asset._id,
          employee: transfer.toEmployee,
          allocatedBy: actorId,
          notes: `Transferred via request ${transfer._id.toString()}`,
        }], { session });
        asset.currentAllocation = allocation._id;
        asset.updatedBy = actorId as unknown as typeof asset.updatedBy;
        await asset.save({ session });
        transfer.status = 'completed';
        transfer.approvedBy = actorId as unknown as typeof transfer.approvedBy;
        transfer.decidedAt = new Date();
        await transfer.save({ session });
      }
    }
  }
}

const stageNames: ApprovalStageName[] = ['department_head', 'asset_manager'];

async function resolveApprovers(requesterId: string): Promise<Record<ApprovalStageName, Types.ObjectId | null>> {
  const requester = await User.findOne({ _id: requesterId, isDeleted: false }).select('department');
  if (!requester) throw ApiError.notFound('Requester not found');

  let departmentHead: Types.ObjectId | null = null;
  if (requester.department) {
    const department = await Department.findOne({
      _id: requester.department,
      isDeleted: false,
      status: 'active',
    }).select('head');
    if (department?.head) {
      const head = await User.findOne({
        _id: department.head,
        isDeleted: false,
        isActive: true,
        status: 'active',
      }).select('_id');
      departmentHead = head?._id ?? null;
    }
    if (!departmentHead) {
      const departmentHeadRole = await Role.findOne({ name: ROLE_NAMES.DEPARTMENT_HEAD }).select('_id');
      const head = departmentHeadRole
        ? await User.findOne({
            role: departmentHeadRole._id,
            department: requester.department,
            isDeleted: false,
            isActive: true,
            status: 'active',
          }).select('_id')
        : null;
      departmentHead = head?._id ?? null;
    }
  }

  const assetManagerRole = await Role.findOne({ name: ROLE_NAMES.ASSET_MANAGER }).select('_id');
  let manager = null;
  if (assetManagerRole) {
    if (requester.department) {
      manager = await User.findOne({
        role: assetManagerRole._id,
        department: requester.department,
        isDeleted: false,
        isActive: true,
        status: 'active',
      }).select('_id');
    }
    if (!manager) {
      manager = await User.findOne({
        role: assetManagerRole._id,
        isDeleted: false,
        isActive: true,
        status: 'active',
      }).select('_id');
    }
  }

  return { department_head: departmentHead, asset_manager: manager?._id ?? null };
}

async function appendHistory(
  request: IApprovalRequest,
  actor: string,
  action: ApprovalHistoryAction,
  stage: ApprovalStageName | null,
  previousStatus: string | null,
  newStatus: string,
  remarks: string,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  await ApprovalHistory.create({
    request: request._id,
    requestType: request.type,
    stage,
    action,
    actor,
    approver: stage ? request.stages.find((item) => item.name === stage)?.approver ?? null : null,
    previousStatus,
    newStatus,
    remarks,
    metadata,
  });
}

export async function createApprovalRequest(input: {
  type: ApprovalRequestType;
  sourceModel: string;
  sourceId: string;
  requesterId: string;
}): Promise<IApprovalRequest> {
  const requester = await User.findOne({ _id: input.requesterId, isDeleted: false }).select('department');
  if (!requester) throw ApiError.notFound('Requester not found');

  const existing = await ApprovalRequest.findOne({
    type: input.type,
    sourceId: input.sourceId,
  });
  if (existing) throw ApiError.conflict('An approval request already exists for this record');

  const approvers = await resolveApprovers(input.requesterId);
  const requestNumber = `AF-REQ-${String(await nextSequence('approval-request')).padStart(6, '0')}`;
  const request = await ApprovalRequest.create({
    requestNumber,
    type: input.type,
    sourceModel: input.sourceModel,
    sourceId: input.sourceId,
    requester: input.requesterId,
    department: requester.department ?? null,
    status: 'pending',
    currentStage: 'department_head',
    stages: stageNames.map((name) => ({
      name,
      approver: approvers[name],
      status: 'pending',
      remarks: '',
      decidedAt: null,
      assignedAt: approvers[name] ? new Date() : null,
    })),
  });

  await appendHistory(request, input.requesterId, 'submitted', null, null, request.status, '');
  if (approvers.department_head) {
    await notify({
      recipient: approvers.department_head,
      type: 'approval.assigned',
      title: 'Approval required',
      message: `Request ${request.requestNumber} is awaiting your Department Head approval.`,
      relatedEntityType: 'ApprovalRequest',
      relatedEntityId: request._id,
    });
  }
  await recordActivity({
    actor: input.requesterId,
    action: 'approval_request.submitted',
    targetType: 'ApprovalRequest',
    targetId: request._id,
    metadata: { requestNumber, type: input.type, sourceId: input.sourceId },
  });
  return request;
}

export async function listApprovalRequests(
  actorId: string,
  roleName: string,
  filters: { status?: string; type?: string; search?: string; department?: string; requester?: string; approver?: string; from?: string; to?: string },
  pagination: PaginationParams,
): Promise<{ items: IApprovalRequest[]; total: number }> {
  const filter: FilterQuery<IApprovalRequest> = {};
  if (filters.status) filter.status = filters.status;
  if (filters.type) filter.type = filters.type;
  if (filters.search) {
    filter.requestNumber = { $regex: filters.search, $options: 'i' };
  }
  if (filters.department) filter.department = filters.department;
  if (filters.requester) filter.requester = filters.requester;
  if (filters.approver) filter['stages.approver'] = filters.approver;
  if (filters.from || filters.to) {
    filter.createdAt = {};
    if (filters.from) filter.createdAt.$gte = new Date(filters.from);
    if (filters.to) filter.createdAt.$lte = new Date(filters.to);
  }
  if (roleName !== ROLE_NAMES.ADMIN) {
    const actor = await User.findById(actorId).select('department');
    const visibility: FilterQuery<IApprovalRequest>[] = [
      { requester: actorId },
      { 'stages.approver': actorId },
    ];
    if (roleName === ROLE_NAMES.DEPARTMENT_HEAD && actor?.department) {
      visibility.push({
        department: actor.department,
        currentStage: 'department_head',
      });
    }
    filter.$or = visibility;
  }
  const [items, total] = await Promise.all([
    ApprovalRequest.find(filter)
      .populate('requester', 'firstName lastName email')
      .populate('department', 'name code')
      .populate('stages.approver', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    ApprovalRequest.countDocuments(filter),
  ]);
  return { items, total };
}

export async function decideApproval(
  actorId: string,
  roleName: string,
  requestId: string,
  decision: 'approved' | 'rejected',
  remarks: string,
): Promise<IApprovalRequest> {
  const request = await ApprovalRequest.findById(requestId);
  if (!request) throw ApiError.notFound('Approval request not found');
  const isAdmin = roleName === ROLE_NAMES.ADMIN;
  if ((!isAdmin && request.status !== 'pending') || (isAdmin && request.status !== 'pending' && request.status !== 'escalated') || !request.currentStage || request.currentStage === 'complete') {
    throw ApiError.conflict('This request is no longer awaiting approval');
  }

  const stage = request.stages.find((item) => item.name === request.currentStage);
  if (!stage || stage.status !== 'pending') throw ApiError.conflict('This approval stage is no longer pending');
  const actor = !isAdmin ? await User.findById(actorId).select('department') : null;
  const isDepartmentHeadForRequest =
    roleName === ROLE_NAMES.DEPARTMENT_HEAD &&
    stage.name === 'department_head' &&
    actor?.department &&
    request.department?.toString() === actor.department.toString();
  if (!isAdmin && (!stage.approver || stage.approver.toString() !== actorId) && !isDepartmentHeadForRequest) {
    throw ApiError.forbidden('You are not the assigned approver for this stage');
  }
  if (stage.approver?.toString() === actorId && request.requester.toString() === actorId) {
    throw ApiError.forbidden('You cannot approve your own request');
  }
  if (!remarks.trim() && (decision === 'rejected' || isAdmin)) {
    throw ApiError.badRequest(isAdmin ? 'An Admin intervention reason is required' : 'A rejection reason is required');
  }

  const previousStatus = request.status;
  let nextApprover: Types.ObjectId | null = null;
  stage.status = isAdmin ? 'overridden' : decision === 'approved' ? 'approved' : 'rejected';
  stage.remarks = remarks.trim();
  stage.decidedAt = new Date();
  if (decision === 'rejected') {
    request.status = 'rejected';
    request.currentStage = null;
  } else {
    const nextIndex = stageNames.indexOf(stage.name) + 1;
    if (nextIndex >= stageNames.length) {
      request.status = 'approved';
      request.currentStage = 'complete';
    } else {
      request.currentStage = stageNames[nextIndex];
      const nextStage = request.stages.find((item) => item.name === request.currentStage);
      if (nextStage?.approver) {
        nextStage.assignedAt = new Date();
        nextApprover = nextStage.approver;
      }
    }
  }
  await withTransaction(async (session) => {
    request.$session(session);
    await request.save({ session });
    if (request.status === 'approved') {
      await completeLinkedRequest(request, actorId, session);
    }
    if (request.type === 'borrowing' && stage.name === 'department_head' && decision === 'approved' && request.status === 'pending') {
      await AssetBorrowing.findByIdAndUpdate(
        request.sourceId,
        { status: 'awaiting_manager' },
        { session },
      );
    }
    if (request.type === 'borrowing' && request.status === 'rejected') {
      await AssetBorrowing.findByIdAndUpdate(
        request.sourceId,
        { status: 'rejected' },
        { session },
      );
    }
    if (request.type === 'borrowing' && request.status === 'approved') {
      await AssetBorrowing.findByIdAndUpdate(
        request.sourceId,
        { status: 'awaiting_handover' },
        { session },
      );
    }
  });
  if (nextApprover) {
    await notify({
      recipient: nextApprover,
      type: 'approval.assigned',
      title: 'Approval required',
      message: `Request ${request.requestNumber} is awaiting your approval.`,
      relatedEntityType: 'ApprovalRequest',
      relatedEntityId: request._id,
    });
  }
  if (request.type === 'borrowing' && request.status === 'approved') {
    await notify({
      recipient: request.requester,
      type: 'borrowing.awaiting_handover',
      title: 'Borrowing approved',
      message: `Request ${request.requestNumber} is approved and awaiting handover.`,
      relatedEntityType: 'AssetBorrowing',
      relatedEntityId: request.sourceId,
    });
  }
  await appendHistory(
    request,
    actorId,
    isAdmin ? 'overridden' : decision,
    stage.name,
    previousStatus,
    request.status,
    remarks,
    isAdmin ? { override: true } : {},
  );
  await notify({
    recipient: request.requester,
    type: `approval.${decision}`,
    title: `Request ${decision}`,
    message: `Request ${request.requestNumber} was ${decision}.`,
    relatedEntityType: 'ApprovalRequest',
    relatedEntityId: request._id,
  });
  return request;
}

export async function getApprovalHistory(requestId: string, actorId: string, roleName: string) {
  const request = await ApprovalRequest.findById(requestId);
  if (!request) throw ApiError.notFound('Approval request not found');
  const canView =
    roleName === ROLE_NAMES.ADMIN ||
    request.requester.toString() === actorId ||
    request.stages.some((stage) => stage.approver?.toString() === actorId);
  if (!canView) throw ApiError.forbidden('You do not have access to this request history');
  return ApprovalHistory.find({ request: requestId })
    .populate('actor', 'firstName lastName email')
    .populate('approver', 'firstName lastName email')
    .sort({ createdAt: 1 });
}

export async function reassignApproval(
  actorId: string,
  roleName: string,
  requestId: string,
  stageName: ApprovalStageName,
  approverId: string,
  reason: string,
): Promise<IApprovalRequest> {
  if (roleName !== ROLE_NAMES.ADMIN) throw ApiError.forbidden('Only Admin can reassign approvers');
  if (!reason.trim()) throw ApiError.badRequest('A reassignment reason is required');
  const [request, approver] = await Promise.all([
    ApprovalRequest.findById(requestId),
    User.findOne({ _id: approverId, isDeleted: false, isActive: true, status: 'active' }),
  ]);
  if (!request) throw ApiError.notFound('Approval request not found');
  if (!approver) throw ApiError.notFound('Replacement approver not found');
  const stage = request.stages.find((item) => item.name === stageName);
  if (!stage || stage.status !== 'pending') throw ApiError.conflict('Only a pending stage can be reassigned');
  const previousApprover = stage.approver?.toString() ?? null;
  stage.approver = approver._id;
  stage.assignedAt = new Date();
  request.status = 'pending';
  await request.save();
  await appendHistory(request, actorId, 'reassigned', stageName, request.status, request.status, reason, {
    previousApprover,
    replacementApprover: approver._id.toString(),
  });
  await notify({
    recipient: approver._id,
    type: 'approval.reassigned',
    title: 'Approval reassigned',
    message: `Request ${request.requestNumber} has been assigned to you.`,
    relatedEntityType: 'ApprovalRequest',
    relatedEntityId: request._id,
  });
  return request;
}

export async function cancelApproval(
  actorId: string,
  roleName: string,
  requestId: string,
  reason = '',
): Promise<IApprovalRequest> {
  const request = await ApprovalRequest.findById(requestId);
  if (!request) throw ApiError.notFound('Approval request not found');
  const isAdmin = roleName === ROLE_NAMES.ADMIN;
  if (!isAdmin && request.requester.toString() !== actorId) {
    throw ApiError.forbidden('Only the requester or Admin can cancel this request');
  }
  if (request.status !== 'pending' && request.status !== 'escalated') {
    throw ApiError.conflict('Only pending requests can be cancelled');
  }
  if (isAdmin && !reason.trim()) throw ApiError.badRequest('An Admin cancellation reason is required');
  const previous = request.status;
  request.status = 'cancelled';
  request.currentStage = null;
  await request.save();
  if (request.type === 'borrowing') {
    await AssetBorrowing.findByIdAndUpdate(request.sourceId, {
      status: 'cancelled',
      cancelledAt: new Date(),
      cancellationReason: reason.trim() || 'Cancelled from approval workflow',
    });
  }
  await appendHistory(
    request,
    actorId,
    'overridden',
    null,
    previous,
    request.status,
    reason.trim() || 'Cancelled by requester',
    isAdmin ? { adminCancellation: true } : {},
  );
  return request;
}

export async function overrideApproval(
  actorId: string,
  roleName: string,
  requestId: string,
  decision: 'approved' | 'rejected',
  reason: string,
): Promise<IApprovalRequest> {
  if (roleName !== ROLE_NAMES.ADMIN) throw ApiError.forbidden('Only Admin can override requests');
  if (!reason.trim()) throw ApiError.badRequest('An Admin override reason is required');
  return decideApproval(actorId, roleName, requestId, decision, reason);
}

export async function escalateApproval(
  actorId: string,
  roleName: string,
  requestId: string,
  reason: string,
): Promise<IApprovalRequest> {
  if (roleName !== ROLE_NAMES.ADMIN) throw ApiError.forbidden('Only Admin can escalate requests');
  if (!reason.trim()) throw ApiError.badRequest('An escalation reason is required');
  const request = await ApprovalRequest.findById(requestId);
  if (!request) throw ApiError.notFound('Approval request not found');
  if (request.status !== 'pending') throw ApiError.conflict('Only pending requests can be escalated');
  const previous = request.status;
  request.status = 'escalated';
  await request.save();
  await appendHistory(
    request,
    actorId,
    'escalated',
    request.currentStage === 'complete' ? null : request.currentStage,
    previous,
    request.status,
    reason,
  );
  await notify({
    recipient: request.requester,
    type: 'approval.escalated',
    title: 'Request escalated',
    message: `Request ${request.requestNumber} was escalated by Admin.`,
    relatedEntityType: 'ApprovalRequest',
    relatedEntityId: request._id,
  });
  return request;
}
