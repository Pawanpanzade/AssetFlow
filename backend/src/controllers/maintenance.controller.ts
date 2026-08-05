import { Request, Response } from 'express';
import * as maintenanceService from '../services/maintenance.service';
import { apiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPagination, parsePagination } from '../utils/pagination';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePagination(req);
  const { items, total } = await maintenanceService.listMaintenanceRequests(
    {
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      asset: typeof req.query.asset === 'string' ? req.query.asset : undefined,
    },
    pagination,
  );
  res
    .status(200)
    .json(apiResponse('Maintenance requests fetched', items, buildPagination(pagination.page, pagination.limit, total)));
});

export const request = asyncHandler(async (req: Request, res: Response) => {
  const result = await maintenanceService.requestMaintenance(req.user!.id, req.body);
  res.status(201).json(apiResponse('Maintenance requested', result));
});

export const approve = asyncHandler(async (req: Request, res: Response) => {
  const result = await maintenanceService.approveMaintenance(
    req.user!.id,
    req.params.id,
    req.body.decision,
    req.body.assignedTechnician,
  );
  res.status(200).json(apiResponse('Maintenance request updated', result));
});

export const progress = asyncHandler(async (req: Request, res: Response) => {
  const result = await maintenanceService.progressMaintenance(req.params.id);
  res.status(200).json(apiResponse('Maintenance marked in progress', result));
});

export const resolve = asyncHandler(async (req: Request, res: Response) => {
  const result = await maintenanceService.resolveMaintenance(req.user!.id, req.params.id, req.body.resolutionNotes);
  res.status(200).json(apiResponse('Maintenance resolved', result));
});
