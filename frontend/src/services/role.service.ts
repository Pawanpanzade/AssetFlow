import { apiClient } from './apiClient'
import type { ApiEnvelope } from '@/types/common.types'

export interface Role {
  _id: string
  name: string
  displayName: string
  permissions: string[]
  isSystemRole: boolean
  status: 'active' | 'inactive'
}

export async function listRoles() {
  const { data } = await apiClient.get<ApiEnvelope<Role[]>>('/roles')
  return data.data
}

export async function createRole(input: { name: string; displayName: string; permissions: string[] }) {
  const { data } = await apiClient.post<ApiEnvelope<Role>>('/roles', input)
  return data.data
}

export async function updateRole(id: string, input: Partial<{ displayName: string; permissions: string[]; status: 'active' | 'inactive' }>) {
  const { data } = await apiClient.patch<ApiEnvelope<Role>>(`/roles/${id}`, input)
  return data.data
}

export async function deleteRole(id: string) {
  await apiClient.delete(`/roles/${id}`)
}

export async function assignUserRole(userId: string, roleId: string) {
  const { data } = await apiClient.patch(`/auth/users/${userId}/role`, { roleId })
  return data.data
}
