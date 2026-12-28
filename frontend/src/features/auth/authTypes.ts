import type { Role, User } from '../../types'

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

export interface TokenResponse extends AuthTokens {
  tokenType: 'Bearer'
  expiresIn: number
}

export interface LoginResponse extends TokenResponse {
  user: User
}

export interface PatientRegistrationRequest {
  name: string
  email: string
  password: string
  phone: string
  age: number
  bloodGroup: string
}

export interface PatientRegistrationResponse {
  id: number
  name: string
  email: string
  role: Role.PATIENT
  phone: string
}

export interface AuthError {
  message: string
  status?: number
  fieldErrors?: Record<string, string>
  sessionAvailable?: boolean
}

export type AuthStatus =
  | 'initializing'
  | 'authenticated'
  | 'unauthenticated'
  | 'restoreFailed'
