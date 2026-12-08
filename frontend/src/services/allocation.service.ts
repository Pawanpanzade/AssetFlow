import { apiClient } from './apiClient'
import type { ApiEnvelope } from '@/types/common.types'

export interface Allocation {
  _id: string
  asset: { _id: string; assetTag: string; name: string; status: string } | null
  employee: { _id: string; firstName: string; lastName: string; email: string } | null
  allocatedBy: { _id: string; firstName: string; lastName: string } | null
  allocatedAt: string
  returnedAt: string | null
  status: 'active' | 'returned'
}

export async function listAllocations(params: { employee?: string; asset?: string; status?: string; page?: number } = {}) {
  const { data } = await apiClient.get<ApiEnvelope<Allocation[]>>('/allocations', { params })
  return data
}

export async function listMyAllocations() {
  const { data } = await apiClient.get<ApiEnvelope<Allocation[]>>('/allocations/mine')
  return data.data
}

export async function allocateAsset(input: { assetId: string; employeeId: string; notes?: string }) {
  const { data } = await apiClient.post<ApiEnvelope<Allocation>>('/allocations', input)
  return data.data
}

export async function requestAllocation(input: { assetId: string; reason?: string }) {
  const { data } = await apiClient.post<ApiEnvelope<{ _id: string }>>('/allocations/request', input)
  return data.data
}
