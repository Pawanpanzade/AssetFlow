import { apiClient } from './apiClient'

export interface HealthData {
  uptimeSeconds: number
  database: string
  timestamp: string
}

interface ApiResponseBody<T> {
  success: boolean
  message: string
  data: T
}

export async function fetchHealth(): Promise<ApiResponseBody<HealthData>> {
  const { data } = await apiClient.get<ApiResponseBody<HealthData>>('/health')
  return data
}
