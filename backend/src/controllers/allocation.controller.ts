import { Request, Response } from 'express';
import * as allocationService from '../services/allocation.service';
import { apiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPagination, parsePagination } from '../utils/pagination';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePagination(req);
  const { items, total } = await allocationService.listAllocations(
    {
      employee: typeof req.query.employee === 'string' ? req.query.employee : undefined,
      asset: typeof req.query.asset === 'string' ? req.query.asset : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
    },
    pagination,
  );
  res
    .status(200)
    .json(apiResponse('Allocations fetched', items, buildPagination(pagination.page, pagination.limit, total)));
});

export const listMine = asyncHandler(async (req: Request, res: Response) => {
  const items = await allocationService.listMyAllocations(req.user!.id);
  res.status(200).json(apiResponse('My allocations fetched', items));
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const allocation = await allocationService.getAllocation(req.params.id);
  res.status(200).json(apiResponse('Allocation fetched', allocation));
});

export const allocate = asyncHandler(async (req: Request, res: Response) => {
  const allocation = await allocationService.allocateAsset(req.user!.id, req.body);
  res.status(201).json(apiResponse('Asset allocated', allocation));
});

export const request = asyncHandler(async (req: Request, res: Response) => {
  const request = await allocationService.requestAllocation(req.user!.id, req.body);
  res.status(201).json(apiResponse('Allocation request submitted', request));
});
