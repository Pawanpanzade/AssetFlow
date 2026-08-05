import { apiClient } from './apiClient'
import type { ApiEnvelope } from '@/types/common.types'

export interface DashboardKpis {
  totalAssets: number
  availableAssets: number
  allocatedAssets: number
  maintenanceToday: number
  activeBookings: number
  pendingTransfers: number
}

export async function fetchKpis() {
  const { data } = await apiClient.get<ApiEnvelope<DashboardKpis>>('/dashboard/kpis')
  return data.data
}

export async function fetchByCategoryReport() {
  const { data } = await apiClient.get<ApiEnvelope<{ category: string; count: number }[]>>(
    '/dashboard/reports/by-category',
  )
  return data.data
}

export async function fetchByStatusReport() {
  const { data } = await apiClient.get<ApiEnvelope<{ status: string; count: number }[]>>(
    '/dashboard/reports/by-status',
  )
  return data.data
}
