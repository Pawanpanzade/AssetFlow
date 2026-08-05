import { apiClient } from './apiClient'
import type { ApiEnvelope } from '@/types/common.types'

export interface Notification {
  _id: string
  type: string
  title: string
  message: string
  isRead: boolean
  createdAt: string
}

export async function listNotifications(page = 1) {
  const { data } = await apiClient.get<ApiEnvelope<{ items: Notification[]; unreadCount: number }>>(
    '/notifications',
    { params: { page, limit: 10 } },
  )
  return data.data
}

export async function markNotificationRead(id: string) {
  await apiClient.patch(`/notifications/${id}/read`)
}

export async function markAllNotificationsRead() {
  await apiClient.patch('/notifications/read-all')
}
