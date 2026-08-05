import { Request, Response } from 'express';
import * as returnService from '../services/return.service';
import { apiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPagination, parsePagination } from '../utils/pagination';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePagination(req);
  const { items, total } = await returnService.listReturns(
    { status: typeof req.query.status === 'string' ? req.query.status : undefined },
    pagination,
  );
  res
    .status(200)
    .json(apiResponse('Return requests fetched', items, buildPagination(pagination.page, pagination.limit, total)));
});

export const request = asyncHandler(async (req: Request, res: Response) => {
  const assetReturn = await returnService.requestReturn(req.user!.id, req.body);
  res.status(201).json(apiResponse('Return requested', assetReturn));
});

export const decide = asyncHandler(async (req: Request, res: Response) => {
  const assetReturn = await returnService.decideReturn(
    req.user!.id,
    req.params.id,
    req.body.decision,
    req.body.condition,
  );
  res.status(200).json(apiResponse('Return request updated', assetReturn));
});
