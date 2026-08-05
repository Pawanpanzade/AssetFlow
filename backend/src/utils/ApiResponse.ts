export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponseBody<T> {
  success: boolean;
  message: string;
  data: T | null;
  errors: unknown;
  pagination?: Pagination;
}

export function apiResponse<T>(
  message: string,
  data: T | null = null,
  pagination?: Pagination,
): ApiResponseBody<T> {
  return {
    success: true,
    message,
    data,
    errors: null,
    ...(pagination ? { pagination } : {}),
  };
}
