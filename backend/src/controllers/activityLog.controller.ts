import { Request, Response } from 'express';
import { FilterQuery } from 'mongoose';
import { ActivityLog, IActivityLog } from '../models/ActivityLog.model';
import { apiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPagination, parsePagination } from '../utils/pagination';
import { User } from '../models/User.model';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePagination(req);
  const filter: FilterQuery<IActivityLog> = {};
  const queryValue = (value: unknown): string | undefined =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined;

  const actor = queryValue(req.query.actor);
  if (actor) filter.actor = actor;
  if (typeof req.query.userSearch === 'string' && req.query.userSearch.trim()) {
    const users = await User.find({
      isDeleted: false,
      $or: [
        { firstName: { $regex: req.query.userSearch, $options: 'i' } },
        { lastName: { $regex: req.query.userSearch, $options: 'i' } },
        { email: { $regex: req.query.userSearch, $options: 'i' } },
      ],
    }).select('_id').limit(100);
    filter.actor = { $in: users.map((user) => user._id) };
  }
  const targetType = queryValue(req.query.targetType);
  const targetId = queryValue(req.query.targetId);
  const action = queryValue(req.query.action);
  if (targetType) filter.targetType = targetType;
  if (targetId) filter.targetId = targetId;
  if (action) filter.action = { $regex: action, $options: 'i' };
  const fromValue = queryValue(req.query.from);
  const toValue = queryValue(req.query.to);
  const from = fromValue ? new Date(fromValue) : null;
  const to = toValue ? new Date(toValue) : null;
  if ((from && !Number.isNaN(from.getTime())) || (to && !Number.isNaN(to.getTime()))) {
    filter.createdAt = {};
    if (from && !Number.isNaN(from.getTime())) filter.createdAt.$gte = from;
    if (to && !Number.isNaN(to.getTime())) filter.createdAt.$lte = to;
  }

  const [items, total] = await Promise.all([
    ActivityLog.find(filter)
      .populate('actor', 'firstName lastName email')
      .sort(req.query.sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    ActivityLog.countDocuments(filter),
  ]);

  res
    .status(200)
    .json(apiResponse('Activity logs fetched', items, buildPagination(pagination.page, pagination.limit, total)));
});
