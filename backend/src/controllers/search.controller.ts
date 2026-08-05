import { Request, Response } from 'express';
import { Asset } from '../models/Asset.model';
import { AssetCategory } from '../models/AssetCategory.model';
import { Department } from '../models/Department.model';
import { User } from '../models/User.model';
import { apiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const globalSearch = asyncHandler(async (req: Request, res: Response) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!q) {
    res.status(200).json(apiResponse('Search results', { assets: [], employees: [], departments: [], categories: [] }));
    return;
  }

  const regex = { $regex: q, $options: 'i' };

  const [assets, employees, departments, categories] = await Promise.all([
    Asset.find({
      isDeleted: false,
      $or: [{ name: regex }, { assetTag: regex }, { serialNumber: regex }],
    }).limit(10),
    User.find({
      isDeleted: false,
      $or: [{ firstName: regex }, { lastName: regex }, { email: regex }],
    }).limit(10),
    Department.find({ isDeleted: false, $or: [{ name: regex }, { code: regex }] }).limit(10),
    AssetCategory.find({ isDeleted: false, $or: [{ name: regex }, { code: regex }] }).limit(10),
  ]);

  res.status(200).json(apiResponse('Search results', { assets, employees, departments, categories }));
});
