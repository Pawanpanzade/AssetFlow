import { FilterQuery } from 'mongoose';
import { AssetCategory, IAssetCategory } from '../models/AssetCategory.model';
import { ApiError } from '../utils/ApiError';
import { PaginationParams } from '../utils/pagination';

export async function listCategories(
  search: string | undefined,
  pagination: PaginationParams,
): Promise<{ items: IAssetCategory[]; total: number }> {
  const filter: FilterQuery<IAssetCategory> = { isDeleted: false };
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
    ];
  }

  const [items, total] = await Promise.all([
    AssetCategory.find(filter).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit),
    AssetCategory.countDocuments(filter),
  ]);
  return { items, total };
}

export async function createCategory(
  actorId: string,
  input: { name: string; code: string; description?: string },
): Promise<IAssetCategory> {
  const existing = await AssetCategory.findOne({ code: input.code.toUpperCase(), isDeleted: false });
  if (existing) {
    throw ApiError.conflict('A category with this code already exists');
  }
  return AssetCategory.create({
    name: input.name,
    code: input.code.toUpperCase(),
    description: input.description ?? '',
    createdBy: actorId,
    updatedBy: actorId,
  });
}

export async function updateCategory(
  actorId: string,
  id: string,
  input: { name?: string; description?: string; status?: 'active' | 'inactive' },
): Promise<IAssetCategory> {
  const category = await AssetCategory.findOne({ _id: id, isDeleted: false });
  if (!category) {
    throw ApiError.notFound('Category not found');
  }
  if (input.name !== undefined) category.name = input.name;
  if (input.description !== undefined) category.description = input.description;
  if (input.status !== undefined) category.status = input.status;
  category.updatedBy = actorId as unknown as typeof category.updatedBy;
  await category.save();
  return category;
}

export async function deleteCategory(id: string): Promise<void> {
  const category = await AssetCategory.findOne({ _id: id, isDeleted: false });
  if (!category) {
    throw ApiError.notFound('Category not found');
  }
  category.isDeleted = true;
  await category.save();
}
