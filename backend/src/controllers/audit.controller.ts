import { Request, Response } from 'express';
import * as auditService from '../services/audit.service';
import { apiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const listCycles = asyncHandler(async (_req: Request, res: Response) => {
  const cycles = await auditService.listAuditCycles();
  res.status(200).json(apiResponse('Audit cycles fetched', cycles));
});

export const createCycle = asyncHandler(async (req: Request, res: Response) => {
  const cycle = await auditService.createAuditCycle(req.user!.id, req.body);
  res.status(201).json(apiResponse('Audit cycle created', cycle));
});

export const startCycle = asyncHandler(async (req: Request, res: Response) => {
  const cycle = await auditService.startAuditCycle(req.params.id);
  res.status(200).json(apiResponse('Audit cycle started', cycle));
});

export const closeCycle = asyncHandler(async (req: Request, res: Response) => {
  const cycle = await auditService.closeAuditCycle(req.user!.id, req.params.id);
  res.status(200).json(apiResponse('Audit cycle closed', cycle));
});

export const listDetails = asyncHandler(async (req: Request, res: Response) => {
  const details = await auditService.listAuditDetails(req.params.id);
  res.status(200).json(apiResponse('Audit details fetched', details));
});

export const verifyDetail = asyncHandler(async (req: Request, res: Response) => {
  const detail = await auditService.verifyAuditDetail(req.user!.id, req.params.detailId, req.body);
  res.status(200).json(apiResponse('Audit detail updated', detail));
});
