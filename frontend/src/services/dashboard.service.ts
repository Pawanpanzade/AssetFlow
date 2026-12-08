import { apiClient } from './apiClient'
import type { ApiEnvelope } from '@/types/common.types'

export interface DashboardKpis {
  totalAssets: number
  availableAssets: number
  allocatedAssets: number
  maintenanceToday: number
  activeBookings: number
  pendingTransfers: number
  pendingApprovals: number
  pendingBorrowings: number
  overdueBorrowings: number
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

export async function downloadPdfReport() {
  const response = await apiClient.get('/dashboard/reports/pdf', { responseType: 'blob' })
  const url = window.URL.createObjectURL(response.data)
  const link = document.createElement('a')
  link.href = url
  link.download = `AssetFlow-Report-${new Date().toISOString().slice(0, 10)}.pdf`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}

export async function fetchByStatusReport() {
  const { data } = await apiClient.get<ApiEnvelope<{ status: string; count: number }[]>>(
    '/dashboard/reports/by-status',
  )
  return data.data
}
