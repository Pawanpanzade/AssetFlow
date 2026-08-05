import { IResource, Resource } from '../models/Resource.model';
import { ApiError } from '../utils/ApiError';

export async function listResources(status?: string): Promise<IResource[]> {
  const filter: Record<string, unknown> = { isDeleted: false };
  if (status) filter.status = status;
  return Resource.find(filter).sort({ createdAt: -1 });
}

export async function createResource(
  actorId: string,
  input: { name: string; type: string; location?: string; capacity?: number },
): Promise<IResource> {
  return Resource.create({
    name: input.name,
    type: input.type,
    location: input.location ?? '',
    capacity: input.capacity ?? null,
    createdBy: actorId,
    updatedBy: actorId,
  });
}

export async function updateResource(
  actorId: string,
  id: string,
  input: { name?: string; location?: string; capacity?: number; status?: 'available' | 'inactive' },
): Promise<IResource> {
  const resource = await Resource.findOne({ _id: id, isDeleted: false });
  if (!resource) {
    throw ApiError.notFound('Resource not found');
  }
  if (input.name !== undefined) resource.name = input.name;
  if (input.location !== undefined) resource.location = input.location;
  if (input.capacity !== undefined) resource.capacity = input.capacity;
  if (input.status !== undefined) resource.status = input.status;
  resource.updatedBy = actorId as unknown as typeof resource.updatedBy;
  await resource.save();
  return resource;
}

export async function deleteResource(id: string): Promise<void> {
  const resource = await Resource.findOne({ _id: id, isDeleted: false });
  if (!resource) {
    throw ApiError.notFound('Resource not found');
  }
  resource.isDeleted = true;
  await resource.save();
}
