import { Request, Response } from 'express';
import * as roleService from '../services/role.service';
import { apiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const list = asyncHandler(async (_req: Request, res: Response) => {
  const roles = await roleService.listRoles();
  res.status(200).json(apiResponse('Roles fetched', roles));
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const role = await roleService.createRole(req.user!.id, req.body);
  res.status(201).json(apiResponse('Role created', role));
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const role = await roleService.updateRole(req.user!.id, req.params.id, req.body);
  res.status(200).json(apiResponse('Role updated', role));
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await roleService.deleteRole(req.params.id);
  res.status(200).json(apiResponse('Role deleted'));
});
