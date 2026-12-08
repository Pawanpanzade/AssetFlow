import { apiClient } from './apiClient'
import type { ApiEnvelope } from '@/types/common.types'

export type AssetStatus =
  | 'available'
  | 'allocated'
  | 'reserved'
  | 'under_maintenance'
  | 'lost'
  | 'retired'
  | 'disposed'

export interface Asset {
  _id: string
  assetTag: string
  name: string
  category: { _id: string; name: string; code: string }
  serialNumber: string
  description: string
  department: { _id: string; name: string; code: string } | null
  status: AssetStatus
  qrCodeDataUrl: string | null
  purchaseCost: number | null
  createdAt: string
}

export async function listAssets(params: {
  search?: string
  status?: string
  category?: string
  page?: number
}) {
  const { data } = await apiClient.get<ApiEnvelope<Asset[]>>('/assets', { params })
  return data
}

export async function getAsset(id: string) {
  const { data } = await apiClient.get<ApiEnvelope<Asset>>(`/assets/${id}`)
  return data.data
}

export async function createAsset(input: {
  name: string
  category: string
  serialNumber?: string
  description?: string
  department?: string | null
  purchaseCost?: number
}) {
  const { data } = await apiClient.post<ApiEnvelope<Asset>>('/assets', input)
  return data.data
}

export async function updateAsset(id: string, input: Record<string, unknown>) {
  const { data } = await apiClient.patch<ApiEnvelope<Asset>>(`/assets/${id}`, input)
  return data.data
}

export async function deleteAsset(id: string) {
  await apiClient.delete(`/assets/${id}`)
}

export function csvTemplateUrl(baseUrl: string) {
  return `${baseUrl}/assets/csv-template`
}

export interface CsvImportResult {
  totalRows: number
  successCount: number
  failedCount: number
  errors: { row: number; serialNumber: string; reason: string }[]
}

export async function importAssetsCsv(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await apiClient.post<ApiEnvelope<CsvImportResult>>('/assets/csv-import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data.data
}
