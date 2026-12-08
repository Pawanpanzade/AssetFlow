import type { AuthUser, LoginPayload, SignupPayload } from '@/types/auth.types'
import { apiClient } from './apiClient'
import { setAccessToken } from './tokenStore'

interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
}

let refreshSessionPromise: Promise<string | null> | null = null

export async function signup(payload: SignupPayload): Promise<AuthUser> {
  const { data } = await apiClient.post<ApiEnvelope<AuthUser>>('/auth/signup', payload)
  return data.data
}

export async function login(payload: LoginPayload): Promise<AuthUser> {
  const { data } = await apiClient.post<ApiEnvelope<{ accessToken: string; user: AuthUser }>>(
    '/auth/login',
    payload,
  )
  setAccessToken(data.data.accessToken)
  return data.data.user
}

export async function fetchMe(): Promise<AuthUser> {
  const { data } = await apiClient.get<ApiEnvelope<AuthUser>>('/auth/me')
  return data.data
}

export async function tryRefreshSession(): Promise<string | null> {
  if (!refreshSessionPromise) {
    refreshSessionPromise = apiClient
      .post<ApiEnvelope<{ accessToken: string }>>('/auth/refresh')
      .then(({ data }) => {
        setAccessToken(data.data.accessToken)
        return data.data.accessToken
      })
      .catch(() => null)
      .finally(() => {
        refreshSessionPromise = null
      })
  }
  return refreshSessionPromise
}

export async function logout(): Promise<void> {
  await apiClient.post('/auth/logout')
  setAccessToken(null)
}

export async function logoutAll(): Promise<void> {
  await apiClient.post('/auth/logout-all')
  setAccessToken(null)
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await apiClient.post('/auth/change-password', { currentPassword, newPassword })
}

export async function forgotPassword(email: string): Promise<{ resetLink?: string }> {
  const { data } = await apiClient.post<ApiEnvelope<{ resetLink?: string } | null>>(
    '/auth/forgot-password',
    { email },
  )
  return data.data ?? {}
}

export async function resetPassword(
  email: string,
  token: string,
  newPassword: string,
): Promise<void> {
  await apiClient.post('/auth/reset-password', { email, token, newPassword })
}
