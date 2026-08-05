import { Request, Response } from 'express';
import * as departmentService from '../services/department.service';
import { apiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPagination, parsePagination } from '../utils/pagination';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePagination(req);
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const { items, total } = await departmentService.listDepartments(search, pagination);
  res.status(200).json(
    apiResponse('Departments fetched', items, buildPagination(pagination.page, pagination.limit, total)),
  );
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const department = await departmentService.getDepartment(req.params.id);
  res.status(200).json(apiResponse('Department fetched', department));
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const department = await departmentService.createDepartment(req.user!.id, req.body);
  res.status(201).json(apiResponse('Department created', department));
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const department = await departmentService.updateDepartment(req.user!.id, req.params.id, req.body);
  res.status(200).json(apiResponse('Department updated', department));
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await departmentService.deleteDepartment(req.params.id);
  res.status(200).json(apiResponse('Department deleted'));
});
