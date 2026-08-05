import { apiClient } from './apiClient'
import type { ApiEnvelope } from '@/types/common.types'

export interface GlobalSearchResults {
  assets: { _id: string; name: string; assetTag: string }[]
  employees: { _id: string; firstName: string; lastName: string; email: string }[]
  departments: { _id: string; name: string; code: string }[]
  categories: { _id: string; name: string; code: string }[]
}

export async function globalSearch(q: string) {
  const { data } = await apiClient.get<ApiEnvelope<GlobalSearchResults>>('/search', { params: { q } })
  return data.data
}
