import { apiClient } from './apiClient'
import type { ApiEnvelope } from '@/types/common.types'

export interface DirectoryUser {
  _id: string
  firstName: string
  lastName: string
  email: string
  role: { _id: string; name: string; displayName: string }
  department: { _id: string; name: string; code: string } | null
  isActive: boolean
  status: 'active' | 'inactive' | 'suspended'
  createdAt: string
}

export async function listUsers(params: { search?: string; department?: string; role?: string; page?: number }) {
  const { data } = await apiClient.get<ApiEnvelope<DirectoryUser[]>>('/users', { params })
  return data
}

export async function updateUser(
  id: string,
  input: Partial<{ firstName: string; lastName: string; department: string | null; isActive: boolean; status: string }>,
) {
  const { data } = await apiClient.patch<ApiEnvelope<DirectoryUser>>(`/users/${id}`, input)
  return data.data
}

export async function deleteUser(id: string) {
  await apiClient.delete(`/users/${id}`)
}
