import { Request, Response } from 'express';
import * as userService from '../services/user.service';
import { apiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPagination, parsePagination } from '../utils/pagination';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePagination(req);
  const { items, total } = await userService.listUsers(
    {
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      department: typeof req.query.department === 'string' ? req.query.department : undefined,
      role: typeof req.query.role === 'string' ? req.query.role : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
    },
    pagination,
  );
  res.status(200).json(
    apiResponse('Users fetched', items, buildPagination(pagination.page, pagination.limit, total)),
  );
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.getUser(req.params.id);
  res.status(200).json(apiResponse('User fetched', user));
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.updateUser(req.user!.id, req.params.id, req.body);
  res.status(200).json(apiResponse('User updated', user));
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await userService.deleteUser(req.params.id);
  res.status(200).json(apiResponse('User deleted'));
});
