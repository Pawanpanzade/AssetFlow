import { apiClient } from './apiClient'
import type { ApiEnvelope } from '@/types/common.types'

export interface ActivityLog {
  _id: string
  actor: { _id: string; firstName: string; lastName: string; email: string } | null
  action: string
  targetType: string
  metadata: Record<string, unknown>
  createdAt: string
}

export async function listActivityLogs(params: { action?: string; page?: number } = {}) {
  const { data } = await apiClient.get<ApiEnvelope<ActivityLog[]>>('/activity-logs', { params })
  return data
}
