import { Request, Response } from 'express';
import * as categoryService from '../services/assetCategory.service';
import { apiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPagination, parsePagination } from '../utils/pagination';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePagination(req);
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const { items, total } = await categoryService.listCategories(search, pagination);
  res
    .status(200)
    .json(apiResponse('Categories fetched', items, buildPagination(pagination.page, pagination.limit, total)));
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const category = await categoryService.createCategory(req.user!.id, req.body);
  res.status(201).json(apiResponse('Category created', category));
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const category = await categoryService.updateCategory(req.user!.id, req.params.id, req.body);
  res.status(200).json(apiResponse('Category updated', category));
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await categoryService.deleteCategory(req.params.id);
  res.status(200).json(apiResponse('Category deleted'));
});
