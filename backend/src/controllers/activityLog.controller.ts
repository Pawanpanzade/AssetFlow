import { Request, Response } from 'express';
import { FilterQuery } from 'mongoose';
import { ActivityLog, IActivityLog } from '../models/ActivityLog.model';
import { apiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPagination, parsePagination } from '../utils/pagination';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePagination(req);
  const filter: FilterQuery<IActivityLog> = {};

  if (typeof req.query.actor === 'string') filter.actor = req.query.actor;
  if (typeof req.query.action === 'string') filter.action = { $regex: req.query.action, $options: 'i' };
  if (typeof req.query.from === 'string' || typeof req.query.to === 'string') {
    filter.createdAt = {};
    if (typeof req.query.from === 'string') filter.createdAt.$gte = new Date(req.query.from);
    if (typeof req.query.to === 'string') filter.createdAt.$lte = new Date(req.query.to);
  }

  const [items, total] = await Promise.all([
    ActivityLog.find(filter)
      .populate('actor', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    ActivityLog.countDocuments(filter),
  ]);

  res
    .status(200)
    .json(apiResponse('Activity logs fetched', items, buildPagination(pagination.page, pagination.limit, total)));
});
