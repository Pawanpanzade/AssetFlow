import { FilterQuery } from 'mongoose';
import { IResourceBooking, ResourceBooking } from '../models/ResourceBooking.model';
import { Resource } from '../models/Resource.model';
import { ApiError } from '../utils/ApiError';
import { PaginationParams } from '../utils/pagination';
import { recordActivity } from './activityLog.service';
import { createApprovalRequest } from './approval.service';

export async function listBookings(
  filters: { resource?: string; from?: string; to?: string },
  pagination: PaginationParams,
): Promise<{ items: IResourceBooking[]; total: number }> {
  const filter: FilterQuery<IResourceBooking> = { status: { $in: ['pending', 'confirmed'] } };
  if (filters.resource) filter.resource = filters.resource;
  if (filters.from || filters.to) {
    filter.startTime = {};
    if (filters.from) filter.startTime.$gte = new Date(filters.from);
    if (filters.to) filter.startTime.$lte = new Date(filters.to);
  }

  const [items, total] = await Promise.all([
    ResourceBooking.find(filter)
      .populate('resource', 'name type location')
      .populate('bookedBy', 'firstName lastName')
      .sort({ startTime: 1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    ResourceBooking.countDocuments(filter),
  ]);
  return { items, total };
}

export async function createBooking(
  actorId: string,
  input: { resourceId: string; department?: string; purpose?: string; startTime: string; endTime: string },
): Promise<IResourceBooking> {
  const start = new Date(input.startTime);
  const end = new Date(input.endTime);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start >= end) {
    throw ApiError.badRequest('Invalid start/end time range');
  }

  const resource = await Resource.findOne({ _id: input.resourceId, isDeleted: false });
  if (!resource || resource.status !== 'available') {
    throw ApiError.badRequest('Resource is not available for booking');
  }

  const overlapping = await ResourceBooking.findOne({
    resource: input.resourceId,
    status: { $in: ['pending', 'confirmed'] },
    startTime: { $lt: end },
    endTime: { $gt: start },
  });

  if (overlapping) {
    throw ApiError.conflict('This resource is already booked for the requested time slot');
  }

  const booking = await ResourceBooking.create({
    resource: input.resourceId,
    bookedBy: actorId,
    department: input.department ?? null,
    purpose: input.purpose ?? '',
    startTime: start,
    endTime: end,
  });
  await createApprovalRequest({
    type: 'booking',
    sourceModel: 'ResourceBooking',
    sourceId: booking._id.toString(),
    requesterId: actorId,
  });

  await recordActivity({
    actor: actorId,
    action: 'booking.created',
    targetType: 'ResourceBooking',
    targetId: booking._id,
  });

  return booking;
}

export async function cancelBooking(actorId: string, id: string, canManageAny: boolean): Promise<void> {
  const booking = await ResourceBooking.findById(id);
  if (!booking) {
    throw ApiError.notFound('Booking not found');
  }
  if (booking.bookedBy.toString() !== actorId && !canManageAny) {
    throw ApiError.forbidden('You can only cancel your own bookings');
  }
  booking.status = 'cancelled';
  await booking.save();
}
