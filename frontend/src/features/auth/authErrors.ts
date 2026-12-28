import { ApiClientError } from '../../api/axiosInstance'
import type { AuthError } from './authTypes'

export function toAuthError(error: unknown): AuthError {
  if (error instanceof ApiClientError) {
    return {
      message:
        error.data?.message ??
        'Unable to connect to the hospital service. Please try again.',
      status: error.status,
      fieldErrors: error.data?.fieldErrors ?? undefined,
    }
  }

  if (isAuthError(error)) return error

  return {
    message: 'Unable to complete the request. Please try again.',
  }
}

export function isAuthError(error: unknown): error is AuthError {
  return (
    typeof error === 'object' &&
    error !== null &&
    !(error instanceof Error) &&
    'message' in error &&
    typeof error.message === 'string'
  )
}

export function getAuthErrorMessage(error: unknown): string {
  return isAuthError(error)
    ? error.message
    : 'Unable to complete the request. Please try again.'
}
