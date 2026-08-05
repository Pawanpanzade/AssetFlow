export interface AuthRole {
  id: string
  name: string
  displayName: string
  permissions: string[]
}

export interface AuthUser {
  id: string
  firstName: string
  lastName: string
  email: string
  department: string | null
  lastLoginAt: string | null
  role: AuthRole
}

export interface LoginPayload {
  email: string
  password: string
  rememberMe?: boolean
}

export interface SignupPayload {
  firstName: string
  lastName: string
  email: string
  password: string
}
