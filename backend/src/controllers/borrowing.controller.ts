import { Request, Response } from 'express';
import * as borrowingService from '../services/borrowing.service';
import { apiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPagination, parsePagination } from '../utils/pagination';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePagination(req);
  const result = await borrowingService.listBorrowings(
    req.user!.id,
    req.user!.roleName === 'admin',
    req.user!.roleName,
    {
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
    },
    pagination,
  );
  res.status(200).json(apiResponse('Borrowing requests fetched', result.items, buildPagination(pagination.page, pagination.limit, result.total)));
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const result = await borrowingService.createBorrowing(req.user!.id, req.body);
  res.status(201).json(apiResponse('Borrowing request submitted', result));
});

export const eligibleAssets = asyncHandler(async (req: Request, res: Response) => {
  const ownerId = typeof req.query.ownerId === 'string' ? req.query.ownerId : '';
  if (!ownerId) {
    res.status(200).json(apiResponse('Eligible assets fetched', []));
    return;
  }
  const assets = await borrowingService.listEligibleAssets(
    ownerId,
    typeof req.query.search === 'string' ? req.query.search : undefined,
  );
  res.status(200).json(apiResponse('Eligible assets fetched', assets));
});

export const ownerDecision = asyncHandler(async (req: Request, res: Response) => {
  const result = await borrowingService.decideOwner(req.user!.id, req.params.id, req.body.decision, req.body.remarks ?? '');
  res.status(200).json(apiResponse('Owner decision recorded', result));
});

export const cancel = asyncHandler(async (req: Request, res: Response) => {
  const result = await borrowingService.cancelBorrowing(
    req.user!.id,
    req.params.id,
    req.body.reason ?? '',
    req.user!.roleName === 'admin',
  );
  res.status(200).json(apiResponse('Borrowing request cancelled', result));
});

export const handover = asyncHandler(async (req: Request, res: Response) => {
  const result = await borrowingService.confirmHandover(req.user!.id, req.params.id, req.body.condition);
  res.status(200).json(apiResponse('Handover confirmed', result));
});

export const returnAsset = asyncHandler(async (req: Request, res: Response) => {
  const result = await borrowingService.returnBorrowing(req.user!.id, req.params.id, req.body.condition, req.body.remarks ?? '');
  res.status(200).json(apiResponse('Borrowing return recorded', result));
});
