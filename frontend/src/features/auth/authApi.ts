import { z } from 'zod'
import { axiosInstance } from '../../api/axiosInstance'
import { Role } from '../../types'
import type {
  LoginResponse,
  PatientRegistrationRequest,
  PatientRegistrationResponse,
  TokenResponse,
} from './authTypes'

const userSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string(),
  role: z.nativeEnum(Role),
})

const tokenResponseSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  tokenType: z.literal('Bearer'),
  expiresIn: z.number(),
})

const loginResponseSchema = tokenResponseSchema.extend({
  user: userSchema,
})

const registrationResponseSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string(),
  role: z.literal(Role.PATIENT),
  phone: z.string(),
})

export const authApi = {
  async registerPatient(
    request: PatientRegistrationRequest,
  ): Promise<PatientRegistrationResponse> {
    const response = await axiosInstance.post<unknown>('/auth/register', request)
    return registrationResponseSchema.parse(response.data)
  },

  async login(request: {
    email: string
    password: string
  }): Promise<LoginResponse> {
    const response = await axiosInstance.post<unknown>('/auth/login', request)
    return loginResponseSchema.parse(response.data)
  },

  async refresh(refreshToken: string): Promise<TokenResponse> {
    const response = await axiosInstance.post<unknown>('/auth/refresh', {
      refreshToken,
    })
    return tokenResponseSchema.parse(response.data)
  },

  async logout(refreshToken: string): Promise<void> {
    await axiosInstance.post('/auth/logout', { refreshToken })
  },

  async getCurrentUser(): Promise<LoginResponse['user']> {
    const response = await axiosInstance.get<unknown>('/auth/me')
    return userSchema.parse(response.data)
  },
}
