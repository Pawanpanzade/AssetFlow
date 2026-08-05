import { apiClient } from './apiClient'
import type { ApiEnvelope } from '@/types/common.types'

export interface AssetCategory {
  _id: string
  name: string
  code: string
  description: string
  status: 'active' | 'inactive'
}

export async function listCategories(params: { search?: string; page?: number } = {}) {
  const { data } = await apiClient.get<ApiEnvelope<AssetCategory[]>>('/asset-categories', { params })
  return data
}

export async function createCategory(input: { name: string; code: string; description?: string }) {
  const { data } = await apiClient.post<ApiEnvelope<AssetCategory>>('/asset-categories', input)
  return data.data
}

export async function updateCategory(id: string, input: Partial<{ name: string; description: string; status: string }>) {
  const { data } = await apiClient.patch<ApiEnvelope<AssetCategory>>(`/asset-categories/${id}`, input)
  return data.data
}

export async function deleteCategory(id: string) {
  await apiClient.delete(`/asset-categories/${id}`)
}
