export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
  errors: unknown
  pagination?: Pagination
}
