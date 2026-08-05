import { apiClient } from './apiClient'
import type { ApiEnvelope } from '@/types/common.types'

export interface Department {
  _id: string
  name: string
  code: string
  description: string
  head: { _id: string; firstName: string; lastName: string; email: string } | null
  status: 'active' | 'inactive'
  createdAt: string
}

export async function listDepartments(params: { search?: string; page?: number; limit?: number }) {
  const { data } = await apiClient.get<ApiEnvelope<Department[]>>('/departments', { params })
  return data
}

export async function createDepartment(input: {
  name: string
  code: string
  description?: string
  head?: string | null
}) {
  const { data } = await apiClient.post<ApiEnvelope<Department>>('/departments', input)
  return data.data
}

export async function updateDepartment(id: string, input: Partial<{ name: string; description: string; head: string | null; status: 'active' | 'inactive' }>) {
  const { data } = await apiClient.patch<ApiEnvelope<Department>>(`/departments/${id}`, input)
  return data.data
}

export async function deleteDepartment(id: string) {
  await apiClient.delete(`/departments/${id}`)
}
