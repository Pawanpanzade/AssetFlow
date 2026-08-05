import { Request, Response } from 'express';
import * as transferService from '../services/transfer.service';
import { apiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPagination, parsePagination } from '../utils/pagination';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePagination(req);
  const { items, total } = await transferService.listTransfers(
    {
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      asset: typeof req.query.asset === 'string' ? req.query.asset : undefined,
    },
    pagination,
  );
  res
    .status(200)
    .json(apiResponse('Transfer requests fetched', items, buildPagination(pagination.page, pagination.limit, total)));
});

export const request = asyncHandler(async (req: Request, res: Response) => {
  const transfer = await transferService.requestTransfer(req.user!.id, req.body);
  res.status(201).json(apiResponse('Transfer requested', transfer));
});

export const decide = asyncHandler(async (req: Request, res: Response) => {
  const transfer = await transferService.decideTransfer(
    req.user!.id,
    req.params.id,
    req.body.decision,
    req.body.notes,
  );
  res.status(200).json(apiResponse('Transfer request updated', transfer));
});
