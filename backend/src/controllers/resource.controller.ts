import { Request, Response } from 'express';
import { PERMISSIONS } from '../constants/permissions';
import * as bookingService from '../services/booking.service';
import * as resourceService from '../services/resource.service';
import { apiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPagination, parsePagination } from '../utils/pagination';

export const listResources = asyncHandler(async (req: Request, res: Response) => {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const resources = await resourceService.listResources(status);
  res.status(200).json(apiResponse('Resources fetched', resources));
});

export const createResource = asyncHandler(async (req: Request, res: Response) => {
  const resource = await resourceService.createResource(req.user!.id, req.body);
  res.status(201).json(apiResponse('Resource created', resource));
});

export const updateResource = asyncHandler(async (req: Request, res: Response) => {
  const resource = await resourceService.updateResource(req.user!.id, req.params.id, req.body);
  res.status(200).json(apiResponse('Resource updated', resource));
});

export const deleteResource = asyncHandler(async (req: Request, res: Response) => {
  await resourceService.deleteResource(req.params.id);
  res.status(200).json(apiResponse('Resource deleted'));
});

export const listBookings = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePagination(req);
  const { items, total } = await bookingService.listBookings(
    {
      resource: typeof req.query.resource === 'string' ? req.query.resource : undefined,
      from: typeof req.query.from === 'string' ? req.query.from : undefined,
      to: typeof req.query.to === 'string' ? req.query.to : undefined,
    },
    pagination,
  );
  res
    .status(200)
    .json(apiResponse('Bookings fetched', items, buildPagination(pagination.page, pagination.limit, total)));
});

export const createBooking = asyncHandler(async (req: Request, res: Response) => {
  const booking = await bookingService.createBooking(req.user!.id, req.body);
  res.status(201).json(apiResponse('Booking confirmed', booking));
});

export const cancelBooking = asyncHandler(async (req: Request, res: Response) => {
  const canManageAny = req.user!.permissions.includes(PERMISSIONS.WILDCARD) ||
    req.user!.permissions.includes(PERMISSIONS.BOOKINGS_MANAGE_RESOURCES);
  await bookingService.cancelBooking(req.user!.id, req.params.id, canManageAny);
  res.status(200).json(apiResponse('Booking cancelled'));
});
