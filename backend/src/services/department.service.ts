import { FilterQuery } from 'mongoose';
import { Department, IDepartment } from '../models/Department.model';
import { ApiError } from '../utils/ApiError';
import { PaginationParams } from '../utils/pagination';

export async function listDepartments(
  search: string | undefined,
  pagination: PaginationParams,
): Promise<{ items: IDepartment[]; total: number }> {
  const filter: FilterQuery<IDepartment> = { isDeleted: false };
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
    ];
  }

  const [items, total] = await Promise.all([
    Department.find(filter)
      .populate('head', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    Department.countDocuments(filter),
  ]);

  return { items, total };
}

export async function getDepartment(id: string): Promise<IDepartment> {
  const department = await Department.findOne({ _id: id, isDeleted: false }).populate(
    'head',
    'firstName lastName email',
  );
  if (!department) {
    throw ApiError.notFound('Department not found');
  }
  return department;
}

export async function createDepartment(
  actorId: string,
  input: { name: string; code: string; description?: string; head?: string | null },
): Promise<IDepartment> {
  const existing = await Department.findOne({ code: input.code.toUpperCase(), isDeleted: false });
  if (existing) {
    throw ApiError.conflict('A department with this code already exists');
  }

  return Department.create({
    name: input.name,
    code: input.code.toUpperCase(),
    description: input.description ?? '',
    head: input.head ?? null,
    createdBy: actorId,
    updatedBy: actorId,
  });
}

export async function updateDepartment(
  actorId: string,
  id: string,
  input: { name?: string; description?: string; head?: string | null; status?: 'active' | 'inactive' },
): Promise<IDepartment> {
  const department = await Department.findOne({ _id: id, isDeleted: false });
  if (!department) {
    throw ApiError.notFound('Department not found');
  }

  if (input.name !== undefined) department.name = input.name;
  if (input.description !== undefined) department.description = input.description;
  if (input.head !== undefined) department.head = input.head as unknown as typeof department.head;
  if (input.status !== undefined) department.status = input.status;
  department.updatedBy = actorId as unknown as typeof department.updatedBy;

  await department.save();
  return department;
}

export async function deleteDepartment(id: string): Promise<void> {
  const department = await Department.findOne({ _id: id, isDeleted: false });
  if (!department) {
    throw ApiError.notFound('Department not found');
  }
  department.isDeleted = true;
  await department.save();
}
