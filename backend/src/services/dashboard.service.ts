import { Asset } from '../models/Asset.model';
import { MaintenanceRequest } from '../models/MaintenanceRequest.model';
import { ResourceBooking } from '../models/ResourceBooking.model';
import { TransferRequest } from '../models/TransferRequest.model';

export interface DashboardKpis {
  totalAssets: number;
  availableAssets: number;
  allocatedAssets: number;
  maintenanceToday: number;
  activeBookings: number;
  pendingTransfers: number;
}

export async function getDashboardKpis(): Promise<DashboardKpis> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const [
    totalAssets,
    availableAssets,
    allocatedAssets,
    maintenanceToday,
    activeBookings,
    pendingTransfers,
  ] = await Promise.all([
    Asset.countDocuments({ isDeleted: false }),
    Asset.countDocuments({ isDeleted: false, status: 'available' }),
    Asset.countDocuments({ isDeleted: false, status: 'allocated' }),
    MaintenanceRequest.countDocuments({
      status: { $in: ['approved', 'in_progress'] },
      updatedAt: { $gte: startOfDay, $lte: endOfDay },
    }),
    ResourceBooking.countDocuments({ status: 'confirmed', endTime: { $gte: new Date() } }),
    TransferRequest.countDocuments({ status: 'pending' }),
  ]);

  return {
    totalAssets,
    availableAssets,
    allocatedAssets,
    maintenanceToday,
    activeBookings,
    pendingTransfers,
  };
}

export async function getAssetsByCategoryReport() {
  return Asset.aggregate([
    { $match: { isDeleted: false } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
    {
      $lookup: {
        from: 'assetcategories',
        localField: '_id',
        foreignField: '_id',
        as: 'category',
      },
    },
    { $unwind: '$category' },
    { $project: { _id: 0, category: '$category.name', count: 1 } },
  ]);
}

export async function getAssetsByStatusReport() {
  return Asset.aggregate([
    { $match: { isDeleted: false } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $project: { _id: 0, status: '$_id', count: 1 } },
  ]);
}
