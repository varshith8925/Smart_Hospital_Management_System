import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { RootState } from '../../app/store'
import type { User } from '../../types'
import { authApi } from './authApi'
import { toAuthError } from './authErrors'
import type {
  AuthError,
  AuthStatus,
  AuthTokens,
  LoginResponse,
  PatientRegistrationRequest,
  PatientRegistrationResponse,
} from './authTypes'
import {
  clearStoredTokens,
  getStoredTokens,
  storeTokens,
} from './tokenStorage'

interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  status: AuthStatus
  isLoading: boolean
  restoreStarted: boolean
  error: AuthError | null
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  status: 'initializing',
  isLoading: false,
  restoreStarted: false,
  error: null,
}

export const initializeAuth = createAsyncThunk<
  { user: User; accessToken: string; refreshToken: string } | null,
  void,
  { state: RootState; rejectValue: AuthError }
>(
  'auth/initialize',
  async (_, { rejectWithValue }) => {
    const tokens = getStoredTokens()
    if (!tokens) return null

    try {
      const user = await authApi.getCurrentUser()
      const latestTokens = getStoredTokens() ?? tokens
      return { user, ...latestTokens }
    } catch (error) {
      return rejectWithValue({
        ...toAuthError(error),
        sessionAvailable: getStoredTokens() !== null,
      })
    }
  },
  {
    condition: (_, { getState }) => !getState().auth.restoreStarted,
  },
)

export const registerPatient = createAsyncThunk<
  PatientRegistrationResponse,
  PatientRegistrationRequest,
  { rejectValue: AuthError }
>('auth/registerPatient', async (request, { rejectWithValue }) => {
  try {
    return await authApi.registerPatient(request)
  } catch (error) {
    return rejectWithValue(toAuthError(error))
  }
})

export const loginUser = createAsyncThunk<
  LoginResponse,
  { email: string; password: string; rememberMe: boolean },
  { rejectValue: AuthError }
>('auth/login', async ({ email, password, rememberMe }, { rejectWithValue }) => {
  try {
    const response = await authApi.login({ email, password })
    storeTokens(
      {
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
      },
      rememberMe,
    )
    return response
  } catch (error) {
    return rejectWithValue(toAuthError(error))
  }
})

export const logoutUser = createAsyncThunk<
  void,
  void,
  { rejectValue: AuthError }
>('auth/logout', async (_, { rejectWithValue }) => {
  const tokens = getStoredTokens()
  try {
    if (tokens) await authApi.logout(tokens.refreshToken)
  } catch (error) {
    return rejectWithValue(toAuthError(error))
  } finally {
    clearStoredTokens()
  }
})

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    tokensRotated(
      state,
      action: { payload: AuthTokens },
    ) {
      state.accessToken = action.payload.accessToken
      state.refreshToken = action.payload.refreshToken
    },
    authSessionExpired(state) {
      state.user = null
      state.accessToken = null
      state.refreshToken = null
      state.status = 'unauthenticated'
      state.isLoading = false
      state.error = null
    },
    retryAuthInitialization(state) {
      state.status = 'initializing'
      state.restoreStarted = false
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(initializeAuth.pending, (state) => {
        state.restoreStarted = true
        state.status = 'initializing'
        state.error = null
      })
      .addCase(initializeAuth.fulfilled, (state, action) => {
        state.isLoading = false
        if (action.payload) {
          state.user = action.payload.user
          state.accessToken = action.payload.accessToken
          state.refreshToken = action.payload.refreshToken
          state.status = 'authenticated'
        } else {
          state.user = null
          state.accessToken = null
          state.refreshToken = null
          state.status = 'unauthenticated'
        }
      })
      .addCase(initializeAuth.rejected, (state, action) => {
        state.user = null
        state.accessToken = null
        state.refreshToken = null
        state.status = action.payload?.sessionAvailable
          ? 'restoreFailed'
          : 'unauthenticated'
        state.error = action.payload ?? null
        state.isLoading = false
      })
      .addCase(registerPatient.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(registerPatient.fulfilled, (state) => {
        state.isLoading = false
      })
      .addCase(registerPatient.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload ?? null
      })
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false
        state.user = action.payload.user
        state.accessToken = action.payload.accessToken
        state.refreshToken = action.payload.refreshToken
        state.status = 'authenticated'
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload ?? null
      })
      .addCase(logoutUser.pending, (state) => {
        state.isLoading = true
      })
      .addCase(logoutUser.fulfilled, () => ({
        ...initialState,
        status: 'unauthenticated',
        restoreStarted: true,
      }))
      .addCase(logoutUser.rejected, (_state, action) => ({
        ...initialState,
        status: 'unauthenticated',
        restoreStarted: true,
        error: action.payload ?? null,
      }))
  },
})

export const {
  authSessionExpired,
  retryAuthInitialization,
  tokensRotated,
} = authSlice.actions
export const authReducer = authSlice.reducer

export function selectAuthUser(state: RootState): User | null {
  return state.auth.user
}

export function selectAuthStatus(state: RootState): AuthStatus {
  return state.auth.status
}

export function selectAuthLoading(state: RootState): boolean {
  return state.auth.isLoading
}

export function selectAuthError(state: RootState): AuthError | null {
  return state.auth.error
}
