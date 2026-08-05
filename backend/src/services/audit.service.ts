import { Asset } from '../models/Asset.model';
import { AuditCycle, IAuditCycle } from '../models/AuditCycle.model';
import { AuditDetail, IAuditDetail } from '../models/AuditDetail.model';
import { ApiError } from '../utils/ApiError';
import { recordActivity } from './activityLog.service';

export async function listAuditCycles(): Promise<IAuditCycle[]> {
  return AuditCycle.find().sort({ createdAt: -1 });
}

export async function createAuditCycle(
  actorId: string,
  input: { name: string; startDate: string; endDate: string; assetIds: string[]; auditorId: string },
): Promise<IAuditCycle> {
  const cycle = await AuditCycle.create({
    name: input.name,
    startDate: new Date(input.startDate),
    endDate: new Date(input.endDate),
    createdBy: actorId,
    updatedBy: actorId,
  });

  const assets = await Asset.find({ _id: { $in: input.assetIds }, isDeleted: false });

  await AuditDetail.insertMany(
    assets.map((asset) => ({
      auditCycle: cycle._id,
      asset: asset._id,
      auditor: input.auditorId,
    })),
  );

  return cycle;
}

export async function startAuditCycle(id: string): Promise<IAuditCycle> {
  const cycle = await AuditCycle.findById(id);
  if (!cycle) {
    throw ApiError.notFound('Audit cycle not found');
  }
  cycle.status = 'in_progress';
  await cycle.save();
  return cycle;
}

export async function closeAuditCycle(actorId: string, id: string): Promise<IAuditCycle> {
  const cycle = await AuditCycle.findById(id);
  if (!cycle) {
    throw ApiError.notFound('Audit cycle not found');
  }
  const pendingCount = await AuditDetail.countDocuments({ auditCycle: id, verifiedStatus: 'pending' });
  if (pendingCount > 0) {
    throw ApiError.conflict(`${pendingCount} asset(s) still pending verification`);
  }
  cycle.status = 'closed';
  await cycle.save();

  await recordActivity({ actor: actorId, action: 'audit.closed', targetType: 'AuditCycle', targetId: cycle._id });
  return cycle;
}

export async function listAuditDetails(auditCycleId: string): Promise<IAuditDetail[]> {
  return AuditDetail.find({ auditCycle: auditCycleId })
    .populate('asset', 'assetTag name status')
    .populate('auditor', 'firstName lastName')
    .sort({ createdAt: 1 });
}

export async function verifyAuditDetail(
  actorId: string,
  id: string,
  input: { verifiedStatus: 'verified' | 'missing' | 'damaged'; remarks?: string },
): Promise<IAuditDetail> {
  const detail = await AuditDetail.findById(id);
  if (!detail) {
    throw ApiError.notFound('Audit detail not found');
  }

  detail.verifiedStatus = input.verifiedStatus;
  detail.remarks = input.remarks ?? '';
  detail.verifiedAt = new Date();
  await detail.save();

  if (input.verifiedStatus === 'missing') {
    await Asset.findByIdAndUpdate(detail.asset, { status: 'lost', updatedBy: actorId });
  } else if (input.verifiedStatus === 'damaged') {
    await Asset.findByIdAndUpdate(detail.asset, { status: 'under_maintenance', updatedBy: actorId });
  }

  await recordActivity({
    actor: actorId,
    action: 'audit.asset_verified',
    targetType: 'Asset',
    targetId: detail.asset,
    metadata: { verifiedStatus: input.verifiedStatus },
  });

  return detail;
}
