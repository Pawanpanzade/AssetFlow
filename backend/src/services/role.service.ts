import { IRole, Role } from '../models/Role.model';
import { ApiError } from '../utils/ApiError';

export async function listRoles(): Promise<IRole[]> {
  return Role.find({ isDeleted: false }).sort({ createdAt: 1 });
}

export async function createRole(
  actorId: string,
  input: { name: string; displayName: string; permissions: string[] },
): Promise<IRole> {
  const existing = await Role.findOne({ name: input.name.toLowerCase(), isDeleted: false });
  if (existing) {
    throw ApiError.conflict('A role with this name already exists');
  }

  return Role.create({
    name: input.name.toLowerCase(),
    displayName: input.displayName,
    permissions: input.permissions,
    isSystemRole: false,
    createdBy: actorId,
    updatedBy: actorId,
  });
}

export async function updateRole(
  actorId: string,
  roleId: string,
  input: { displayName?: string; permissions?: string[]; status?: 'active' | 'inactive' },
): Promise<IRole> {
  const role = await Role.findOne({ _id: roleId, isDeleted: false });
  if (!role) {
    throw ApiError.notFound('Role not found');
  }

  if (input.displayName !== undefined) role.displayName = input.displayName;
  if (input.permissions !== undefined) role.permissions = input.permissions;
  if (input.status !== undefined) role.status = input.status;
  role.updatedBy = actorId as unknown as typeof role.updatedBy;

  await role.save();
  return role;
}

export async function deleteRole(roleId: string): Promise<void> {
  const role = await Role.findOne({ _id: roleId, isDeleted: false });
  if (!role) {
    throw ApiError.notFound('Role not found');
  }
  if (role.isSystemRole) {
    throw ApiError.forbidden('System roles cannot be deleted');
  }
  role.isDeleted = true;
  await role.save();
}
