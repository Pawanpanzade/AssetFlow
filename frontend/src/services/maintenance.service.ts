import { apiClient } from './apiClient'
import type { ApiEnvelope } from '@/types/common.types'

export interface MaintenanceRequest {
  _id: string
  asset: { _id: string; assetTag: string; name: string; status: string } | null
  requestedBy: { _id: string; firstName: string; lastName: string } | null
  assignedTechnician: string
  issueDescription: string
  status: 'requested' | 'approved' | 'rejected' | 'in_progress' | 'resolved'
  resolutionNotes: string
  requestedAt: string
}

export async function listMaintenance(params: { status?: string; page?: number } = {}) {
  const { data } = await apiClient.get<ApiEnvelope<MaintenanceRequest[]>>('/maintenance', { params })
  return data
}

export async function requestMaintenance(input: { assetId: string; issueDescription: string }) {
  const { data } = await apiClient.post<ApiEnvelope<MaintenanceRequest>>('/maintenance', input)
  return data.data
}

export async function decideMaintenance(id: string, decision: 'approved' | 'rejected', assignedTechnician?: string) {
  const { data } = await apiClient.patch<ApiEnvelope<MaintenanceRequest>>(`/maintenance/${id}/decision`, {
    decision,
    assignedTechnician,
  })
  return data.data
}

export async function progressMaintenance(id: string) {
  const { data } = await apiClient.patch<ApiEnvelope<MaintenanceRequest>>(`/maintenance/${id}/in-progress`)
  return data.data
}

export async function resolveMaintenance(id: string, resolutionNotes?: string) {
  const { data } = await apiClient.patch<ApiEnvelope<MaintenanceRequest>>(`/maintenance/${id}/resolve`, {
    resolutionNotes,
  })
  return data.data
}
