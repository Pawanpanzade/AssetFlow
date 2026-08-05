import { apiClient } from './apiClient'
import type { ApiEnvelope } from '@/types/common.types'

export interface AuditCycle {
  _id: string
  name: string
  startDate: string
  endDate: string
  status: 'planned' | 'in_progress' | 'closed'
}

export interface AuditDetail {
  _id: string
  auditCycle: string
  asset: { _id: string; assetTag: string; name: string; status: string }
  auditor: { _id: string; firstName: string; lastName: string }
  verifiedStatus: 'pending' | 'verified' | 'missing' | 'damaged'
  remarks: string
}

export async function listAuditCycles() {
  const { data } = await apiClient.get<ApiEnvelope<AuditCycle[]>>('/audits')
  return data.data
}

export async function createAuditCycle(input: {
  name: string
  startDate: string
  endDate: string
  assetIds: string[]
  auditorId: string
}) {
  const { data } = await apiClient.post<ApiEnvelope<AuditCycle>>('/audits', input)
  return data.data
}

export async function startAuditCycle(id: string) {
  const { data } = await apiClient.patch<ApiEnvelope<AuditCycle>>(`/audits/${id}/start`)
  return data.data
}

export async function closeAuditCycle(id: string) {
  const { data } = await apiClient.patch<ApiEnvelope<AuditCycle>>(`/audits/${id}/close`)
  return data.data
}

export async function listAuditDetails(cycleId: string) {
  const { data } = await apiClient.get<ApiEnvelope<AuditDetail[]>>(`/audits/${cycleId}/details`)
  return data.data
}

export async function verifyAuditDetail(
  cycleId: string,
  detailId: string,
  input: { verifiedStatus: 'verified' | 'missing' | 'damaged'; remarks?: string },
) {
  const { data } = await apiClient.patch<ApiEnvelope<AuditDetail>>(
    `/audits/${cycleId}/details/${detailId}`,
    input,
  )
  return data.data
}
