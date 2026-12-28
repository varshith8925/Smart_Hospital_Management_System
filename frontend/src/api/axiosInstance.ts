import axios, {
  type InternalAxiosRequestConfig,
} from 'axios'
import { z } from 'zod'
import { notifications } from '../components/common/notifications'
import type { ApiErrorResponse } from '../types'
import {
  clearStoredTokens,
  getStoredTokens,
  rotateStoredTokens,
} from '../features/auth/tokenStorage'
import type { AuthTokens, TokenResponse } from '../features/auth/authTypes'

declare module 'axios' {
  interface AxiosRequestConfig {
    skipAuth?: boolean
  }

  interface InternalAxiosRequestConfig {
    skipAuth?: boolean
  }
}

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim()
const apiBaseUrl =
  configuredApiBaseUrl ||
  (import.meta.env.DEV ? 'http://localhost:8080/api' : undefined)

if (!apiBaseUrl) {
  throw new Error('VITE_API_BASE_URL must be configured for production.')
}

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

interface AuthSessionCallbacks {
  onTokensRotated?: (tokens: AuthTokens) => void
  onSessionExpired?: () => void
}

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly data?: ApiErrorResponse,
    options?: ErrorOptions,
  ) {
    super(message, options)
    this.name = 'ApiClientError'
  }
}

export const axiosInstance = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
})

let authSessionCallbacks: AuthSessionCallbacks = {}
let refreshPromise: Promise<TokenResponse> | null = null
const tokenResponseSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  tokenType: z.literal('Bearer'),
  expiresIn: z.number(),
})

export function setAuthSessionCallbacks(callbacks: AuthSessionCallbacks): void {
  authSessionCallbacks = callbacks
}

function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (typeof value !== 'object' || value === null) return false
  if (
    !('timestamp' in value) ||
    typeof value.timestamp !== 'string' ||
    !('status' in value) ||
    typeof value.status !== 'number' ||
    !('error' in value) ||
    typeof value.error !== 'string' ||
    !('message' in value) ||
    typeof value.message !== 'string' ||
    !('fieldErrors' in value)
  ) {
    return false
  }

  const { fieldErrors } = value
  return (
    fieldErrors === null ||
    (typeof fieldErrors === 'object' &&
      Object.values(fieldErrors).every((fieldError) => typeof fieldError === 'string'))
  )
}

function toApiClientError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) return error
  if (axios.isAxiosError(error)) {
    const data = isApiErrorResponse(error.response?.data)
      ? error.response.data
      : undefined
    return new ApiClientError(
      data?.message ?? error.message,
      error.response?.status,
      data,
      { cause: error },
    )
  }
  if (error instanceof Error) return new ApiClientError(error.message, undefined, undefined, { cause: error })
  return new ApiClientError('An unexpected API error occurred.')
}

function isAuthEndpoint(url: string | undefined): boolean {
  return Boolean(url && /\/auth\/(login|register|refresh|logout)(?:[/?]|$)/.test(url))
}

function isPublicAuthEndpoint(url: string | undefined): boolean {
  return Boolean(url && /\/auth\/(login|register|refresh)(?:[/?]|$)/.test(url))
}

function normalizeTimeFields(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(normalizeTimeFields)
  }
  if (typeof value !== 'object' || value === null) return value

  const normalized: Record<string, unknown> = {}
  for (const [key, item] of Object.entries(value)) {
    if (
      (key === 'startTime' || key === 'endTime') &&
      typeof item === 'string' &&
      /^\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(item)
    ) {
      normalized[key] = item.slice(0, 5)
    } else {
      normalized[key] = normalizeTimeFields(item)
    }
  }
  return normalized
}

function expireSession(): void {
  clearStoredTokens()
  authSessionCallbacks.onSessionExpired?.()
}

async function refreshTokens(refreshToken: string): Promise<TokenResponse> {
  const response = await axiosInstance.post<unknown>('/auth/refresh', {
    refreshToken,
  })
  const tokens = tokenResponseSchema.parse(response.data)
  rotateStoredTokens({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  })
  authSessionCallbacks.onTokensRotated?.(tokens)
  return tokens
}

axiosInstance.interceptors.request.use((config) => {
  if (!config.skipAuth && !isPublicAuthEndpoint(config.url)) {
    const tokens = getStoredTokens()
    if (tokens) {
      config.headers.set('Authorization', `Bearer ${tokens.accessToken}`)
    }
  }
  return config
})

axiosInstance.interceptors.response.use(
  (response) => {
    response.data = normalizeTimeFields(response.data)
    return response
  },
  async (error: unknown) => {
    const normalizedError = toApiClientError(error)
    if (!axios.isAxiosError(error)) return Promise.reject(normalizedError)

    const config = error.config as RetriableRequestConfig | undefined
    const status = error.response?.status

    if (
      status === 401 &&
      config &&
      !config.skipAuth &&
      !isAuthEndpoint(config.url)
    ) {
      if (config._retry) {
        expireSession()
        return Promise.reject(normalizedError)
      }
      config._retry = true

      const storedTokens = getStoredTokens()
      if (!storedTokens?.refreshToken) {
        if (config.headers.get('Authorization')) expireSession()
        return Promise.reject(normalizedError)
      }

      try {
        if (!refreshPromise) {
          refreshPromise = refreshTokens(storedTokens.refreshToken).finally(() => {
            refreshPromise = null
          })
        }
        const tokens = await refreshPromise
        config.headers.set('Authorization', `Bearer ${tokens.accessToken}`)
        return axiosInstance(config)
      } catch (refreshError) {
        const normalizedRefreshError = toApiClientError(refreshError)
        if (normalizedRefreshError.status === 401) {
          expireSession()
          notifications.error('Your session has expired. Please log in again.')
        } else {
          notifications.error(
            normalizedRefreshError.data?.message ??
              normalizedRefreshError.message,
          )
        }
        return Promise.reject(normalizedRefreshError)
      }
    }

    if (
      !isAuthEndpoint(config?.url) &&
      (status === 403 || status === 404 || status === 409 || status === 500)
    ) {
      notifications.error(
        normalizedError.data?.message ?? normalizedError.message,
      )
    }

    return Promise.reject(normalizedError)
  },
)
