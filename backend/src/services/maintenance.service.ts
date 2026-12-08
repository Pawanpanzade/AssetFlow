import { FilterQuery } from 'mongoose';
import { Asset } from '../models/Asset.model';
import { IMaintenanceRequest, MaintenanceRequest } from '../models/MaintenanceRequest.model';
import { ApiError } from '../utils/ApiError';
import { PaginationParams } from '../utils/pagination';
import { recordActivity } from './activityLog.service';
import { notify } from './notification.service';
import { createApprovalRequest } from './approval.service';
import { ApprovalRequest } from '../models/ApprovalRequest.model';

export async function listMaintenanceRequests(
  filters: { status?: string; asset?: string },
  pagination: PaginationParams,
): Promise<{ items: IMaintenanceRequest[]; total: number }> {
  const filter: FilterQuery<IMaintenanceRequest> = {};
  if (filters.status) filter.status = filters.status;
  if (filters.asset) filter.asset = filters.asset;

  const [items, total] = await Promise.all([
    MaintenanceRequest.find(filter)
      .populate('asset', 'assetTag name status')
      .populate('requestedBy', 'firstName lastName')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    MaintenanceRequest.countDocuments(filter),
  ]);
  return { items, total };
}

export async function requestMaintenance(
  actorId: string,
  input: { assetId: string; issueDescription: string },
): Promise<IMaintenanceRequest> {
  const asset = await Asset.findOne({ _id: input.assetId, isDeleted: false });
  if (!asset) {
    throw ApiError.notFound('Asset not found');
  }
  if (asset.status === 'disposed' || asset.status === 'retired') {
    throw ApiError.badRequest(`Cannot raise maintenance for a ${asset.status} asset`);
  }

  const request = await MaintenanceRequest.create({
    asset: asset._id,
    requestedBy: actorId,
    issueDescription: input.issueDescription,
  });
  await createApprovalRequest({
    type: 'maintenance',
    sourceModel: 'MaintenanceRequest',
    sourceId: request._id.toString(),
    requesterId: actorId,
  });
  return request;
}

export async function approveMaintenance(
  actorId: string,
  id: string,
  decision: 'approved' | 'rejected',
  assignedTechnician?: string,
): Promise<IMaintenanceRequest> {
  const request = await MaintenanceRequest.findById(id);
  if (!request) {
    throw ApiError.notFound('Maintenance request not found');
  }
  if (request.status !== 'requested') {
    throw ApiError.conflict('This request has already been decided');
  }
  const approval = await ApprovalRequest.findOne({ type: 'maintenance', sourceId: request._id, status: 'pending' });
  if (approval) {
    throw ApiError.conflict('This maintenance request must be decided through the approval workflow');
  }

  request.approvedBy = actorId as unknown as typeof request.approvedBy;

  if (decision === 'rejected') {
    request.status = 'rejected';
    await request.save();
    await notify({
      recipient: request.requestedBy,
      type: 'maintenance.rejected',
      title: 'Maintenance request rejected',
      message: 'Your maintenance request was rejected.',
      relatedEntityType: 'MaintenanceRequest',
      relatedEntityId: request._id,
    });
    return request;
  }

  request.status = 'approved';
  request.assignedTechnician = assignedTechnician ?? '';
  await request.save();

  await Asset.findByIdAndUpdate(request.asset, { status: 'under_maintenance', updatedBy: actorId });

  await notify({
    recipient: request.requestedBy,
    type: 'maintenance.approved',
    title: 'Maintenance request approved',
    message: 'Your maintenance request has been approved and is being scheduled.',
    relatedEntityType: 'MaintenanceRequest',
    relatedEntityId: request._id,
  });

  return request;
}

export async function progressMaintenance(id: string): Promise<IMaintenanceRequest> {
  const request = await MaintenanceRequest.findById(id);
  if (!request) {
    throw ApiError.notFound('Maintenance request not found');
  }
  if (request.status !== 'approved') {
    throw ApiError.conflict('Only approved requests can move to in-progress');
  }
  request.status = 'in_progress';
  await request.save();
  return request;
}

export async function resolveMaintenance(
  actorId: string,
  id: string,
  resolutionNotes?: string,
): Promise<IMaintenanceRequest> {
  const request = await MaintenanceRequest.findById(id);
  if (!request) {
    throw ApiError.notFound('Maintenance request not found');
  }
  if (request.status !== 'in_progress' && request.status !== 'approved') {
    throw ApiError.conflict('Only in-progress requests can be resolved');
  }

  request.status = 'resolved';
  request.resolutionNotes = resolutionNotes ?? '';
  request.resolvedAt = new Date();
  await request.save();

  await Asset.findByIdAndUpdate(request.asset, { status: 'available', updatedBy: actorId });

  await recordActivity({
    actor: actorId,
    action: 'maintenance.resolved',
    targetType: 'Asset',
    targetId: request.asset,
  });

  await notify({
    recipient: request.requestedBy,
    type: 'maintenance.resolved',
    title: 'Maintenance resolved',
    message: 'The asset you reported is now available again.',
    relatedEntityType: 'MaintenanceRequest',
    relatedEntityId: request._id,
  });

  return request;
}
