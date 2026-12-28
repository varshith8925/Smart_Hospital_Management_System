import type { AuthTokens } from './authTypes'

const storageKey = 'smart-hospital-auth-tokens'

function getBrowserStorage(storage: 'local' | 'session'): Storage | null {
  if (typeof window === 'undefined') return null
  return storage === 'local' ? window.localStorage : window.sessionStorage
}

function isAuthTokens(value: unknown): value is AuthTokens {
  if (typeof value !== 'object' || value === null) return false
  return (
    'accessToken' in value &&
    typeof value.accessToken === 'string' &&
    'refreshToken' in value &&
    typeof value.refreshToken === 'string'
  )
}

export function getStoredTokenStorage(): 'local' | 'session' | null {
  if (getBrowserStorage('local')?.getItem(storageKey)) return 'local'
  if (getBrowserStorage('session')?.getItem(storageKey)) return 'session'
  return null
}

export function getStoredTokens(): AuthTokens | null {
  const storageType = getStoredTokenStorage()
  if (!storageType) return null

  const storage = getBrowserStorage(storageType)
  const rawTokens = storage?.getItem(storageKey)
  if (!rawTokens) return null

  try {
    const parsedTokens: unknown = JSON.parse(rawTokens)
    if (isAuthTokens(parsedTokens)) return parsedTokens
  } catch {
    clearStoredTokens()
    return null
  }

  clearStoredTokens()
  return null
}

export function storeTokens(tokens: AuthTokens, rememberMe: boolean): void {
  clearStoredTokens()
  const storage = getBrowserStorage(rememberMe ? 'local' : 'session')
  storage?.setItem(storageKey, JSON.stringify(tokens))
}

export function rotateStoredTokens(tokens: AuthTokens): void {
  const storageType = getStoredTokenStorage()
  if (!storageType) return
  getBrowserStorage(storageType)?.setItem(storageKey, JSON.stringify(tokens))
}

export function clearStoredTokens(): void {
  getBrowserStorage('local')?.removeItem(storageKey)
  getBrowserStorage('session')?.removeItem(storageKey)
}
