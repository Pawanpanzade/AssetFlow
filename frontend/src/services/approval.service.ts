import type { ApiEnvelope, Pagination } from '@/types/common.types'
import { apiClient } from './apiClient'

export interface ApprovalStage {
  name: 'department_head' | 'asset_manager'
  approver: { _id: string; firstName: string; lastName: string; email: string } | null
  status: string
  remarks: string
  decidedAt: string | null
}

export interface ApprovalRequest {
  _id: string
  requestNumber: string
  type: string
  status: string
  currentStage: string | null
  requester: { firstName: string; lastName: string; email: string } | null
  department?: { _id: string; name: string; code: string } | null
  sourceModel?: string
  sourceId?: string
  stages: ApprovalStage[]
  createdAt: string
}

export async function listApprovals(params: {
  status?: string
  type?: string
  search?: string
  department?: string
  requester?: string
  approver?: string
  from?: string
  to?: string
}): Promise<{ items: ApprovalRequest[]; pagination?: Pagination }> {
  const { data } = await apiClient.get<ApiEnvelope<ApprovalRequest[]>>('/approvals', { params })
  return { items: data.data, pagination: data.pagination }
}

export async function decideApproval(
  id: string,
  decision: 'approved' | 'rejected',
  remarks = '',
): Promise<ApprovalRequest> {
  const { data } = await apiClient.patch<ApiEnvelope<ApprovalRequest>>(`/approvals/${id}/decision`, {
    decision,
    remarks,
  })
  return data.data
}

export async function getApprovalHistory(id: string) {
  const { data } = await apiClient.get<ApiEnvelope<Array<{
    action: string
    stage: string | null
    remarks: string
    previousStatus: string | null
    newStatus: string
    createdAt: string
    actor: { firstName: string; lastName: string } | null
  }>>>(`/approvals/${id}/history`)
  return data.data
}

export async function reassignApproval(id: string, stage: string, approverId: string, reason: string) {
  const { data } = await apiClient.patch<ApiEnvelope<ApprovalRequest>>(`/approvals/${id}/reassign`, {
    stage,
    approverId,
    reason,
  })
  return data.data
}

export async function cancelApproval(id: string, reason = '') {
  const { data } = await apiClient.patch<ApiEnvelope<ApprovalRequest>>(`/approvals/${id}/cancel`, { reason })
  return data.data
}

export async function escalateApproval(id: string, reason: string) {
  const { data } = await apiClient.patch<ApiEnvelope<ApprovalRequest>>(`/approvals/${id}/escalate`, { reason })
  return data.data
}

export async function overrideApproval(id: string, decision: 'approved' | 'rejected', reason: string) {
  const { data } = await apiClient.patch<ApiEnvelope<ApprovalRequest>>(`/approvals/${id}/override`, {
    decision,
    reason,
  })
  return data.data
}
