import { apiClient } from './apiClient'
import type { ApiEnvelope } from '@/types/common.types'

export interface AssetReturn {
  _id: string
  asset: { _id: string; assetTag: string; name: string } | null
  employee: { _id: string; firstName: string; lastName: string } | null
  status: 'pending' | 'approved' | 'rejected' | 'completed'
  reason: string
  condition: 'good' | 'damaged' | 'lost' | null
  requestedAt: string
}

export async function listReturns(params: { status?: string; page?: number } = {}) {
  const { data } = await apiClient.get<ApiEnvelope<AssetReturn[]>>('/returns', { params })
  return data
}

export async function requestReturn(input: { assetId: string; reason?: string }) {
  const { data } = await apiClient.post<ApiEnvelope<AssetReturn>>('/returns', input)
  return data.data
}

export async function decideReturn(id: string, decision: 'approved' | 'rejected', condition?: string) {
  const { data } = await apiClient.patch<ApiEnvelope<AssetReturn>>(`/returns/${id}/decision`, {
    decision,
    condition,
  })
  return data.data
}
