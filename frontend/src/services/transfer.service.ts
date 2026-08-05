import { apiClient } from './apiClient'
import type { ApiEnvelope } from '@/types/common.types'

export interface TransferRequest {
  _id: string
  asset: { _id: string; assetTag: string; name: string }
  fromEmployee: { _id: string; firstName: string; lastName: string }
  toEmployee: { _id: string; firstName: string; lastName: string }
  requestedBy: { _id: string; firstName: string; lastName: string }
  status: 'pending' | 'approved' | 'rejected' | 'completed'
  reason: string
  requestedAt: string
}

export async function listTransfers(params: { status?: string; page?: number } = {}) {
  const { data } = await apiClient.get<ApiEnvelope<TransferRequest[]>>('/transfers', { params })
  return data
}

export async function requestTransfer(input: { assetId: string; toEmployeeId: string; reason?: string }) {
  const { data } = await apiClient.post<ApiEnvelope<TransferRequest>>('/transfers', input)
  return data.data
}

export async function decideTransfer(id: string, decision: 'approved' | 'rejected', notes?: string) {
  const { data } = await apiClient.patch<ApiEnvelope<TransferRequest>>(`/transfers/${id}/decision`, {
    decision,
    notes,
  })
  return data.data
}
