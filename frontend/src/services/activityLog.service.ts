import { apiClient } from './apiClient'
import type { ApiEnvelope } from '@/types/common.types'

export interface ActivityLog {
  _id: string
  actor: { _id: string; firstName: string; lastName: string; email: string } | null
  action: string
  targetType: string
  metadata: Record<string, unknown>
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  createdAt: string
}

export async function listActivityLogs(params: { action?: string; userSearch?: string; targetType?: string; from?: string; to?: string; sort?: string; page?: number } = {}) {
  const { data } = await apiClient.get<ApiEnvelope<ActivityLog[]>>('/activity-logs', { params })
  return data
}
