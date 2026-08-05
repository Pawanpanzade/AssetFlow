import { FilterQuery } from 'mongoose';
import { IUser, User } from '../models/User.model';
import { ApiError } from '../utils/ApiError';
import { PaginationParams } from '../utils/pagination';

export async function listUsers(
  filters: { search?: string; department?: string; role?: string; status?: string },
  pagination: PaginationParams,
): Promise<{ items: IUser[]; total: number }> {
  const filter: FilterQuery<IUser> = { isDeleted: false };

  if (filters.search) {
    filter.$or = [
      { firstName: { $regex: filters.search, $options: 'i' } },
      { lastName: { $regex: filters.search, $options: 'i' } },
      { email: { $regex: filters.search, $options: 'i' } },
    ];
  }
  if (filters.department) filter.department = filters.department;
  if (filters.role) filter.role = filters.role;
  if (filters.status) filter.status = filters.status;

  const [items, total] = await Promise.all([
    User.find(filter)
      .populate('role', 'name displayName')
      .populate('department', 'name code')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    User.countDocuments(filter),
  ]);

  return { items, total };
}

export async function getUser(id: string): Promise<IUser> {
  const user = await User.findOne({ _id: id, isDeleted: false })
    .populate('role', 'name displayName permissions')
    .populate('department', 'name code');
  if (!user) {
    throw ApiError.notFound('User not found');
  }
  return user;
}

export async function updateUser(
  actorId: string,
  id: string,
  input: {
    firstName?: string;
    lastName?: string;
    department?: string | null;
    isActive?: boolean;
    status?: 'active' | 'inactive' | 'suspended';
  },
): Promise<IUser> {
  const user = await User.findOne({ _id: id, isDeleted: false });
  if (!user) {
    throw ApiError.notFound('User not found');
  }

  if (input.firstName !== undefined) user.firstName = input.firstName;
  if (input.lastName !== undefined) user.lastName = input.lastName;
  if (input.department !== undefined) user.department = input.department as unknown as typeof user.department;
  if (input.isActive !== undefined) user.isActive = input.isActive;
  if (input.status !== undefined) user.status = input.status;
  user.updatedBy = actorId as unknown as typeof user.updatedBy;

  await user.save();
  return user;
}

export async function deleteUser(id: string): Promise<void> {
  const user = await User.findOne({ _id: id, isDeleted: false });
  if (!user) {
    throw ApiError.notFound('User not found');
  }
  user.isDeleted = true;
  user.status = 'inactive';
  await user.save();
}
