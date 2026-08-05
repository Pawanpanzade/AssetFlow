import { Request, Response } from 'express';
import * as notificationService from '../services/notification.service';
import { apiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPagination, parsePagination } from '../utils/pagination';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePagination(req);
  const { items, total, unreadCount } = await notificationService.listForUser(req.user!.id, pagination);
  res.status(200).json(
    apiResponse(
      'Notifications fetched',
      { items, unreadCount },
      buildPagination(pagination.page, pagination.limit, total),
    ),
  );
});

export const markRead = asyncHandler(async (req: Request, res: Response) => {
  await notificationService.markRead(req.user!.id, req.params.id);
  res.status(200).json(apiResponse('Notification marked as read'));
});

export const markAllRead = asyncHandler(async (req: Request, res: Response) => {
  await notificationService.markAllRead(req.user!.id);
  res.status(200).json(apiResponse('All notifications marked as read'));
});
