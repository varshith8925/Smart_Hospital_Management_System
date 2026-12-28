import { configureStore } from '@reduxjs/toolkit'
import { AxiosHeaders, type AxiosRequestConfig } from 'axios'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MockAdapter from 'axios-mock-adapter'
import { Provider } from 'react-redux'
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest'
import { axiosInstance, setAuthSessionCallbacks } from '../../api/axiosInstance'
import { AuthPage } from '../../pages/AuthPage'
import { PatientLayout } from '../../components/layouts/PatientLayout'
import { Role } from '../../types'
import { patientReducer } from '../patient/patientSlice'
import { appointmentReducer } from '../appointments/appointmentSlice'
import { doctorReducer } from '../doctor/doctorSlice'
import { prescriptionReducer } from '../prescriptions/prescriptionSlice'
import { adminReducer } from '../admin/adminSlice'
import { ThemeProvider } from '../../context/ThemeProvider'
import {
  authReducer,
  authSessionExpired,
  initializeAuth,
  loginUser,
  logoutUser,
  retryAuthInitialization,
  tokensRotated,
} from './authSlice'
import { LoginForm } from './components/LoginForm'
import { RegisterForm } from './components/RegisterForm'
import { ProtectedRoute } from './routes/ProtectedRoute'
import { PublicRoute } from './routes/PublicRoute'
import { RoleBasedRoute } from './routes/RoleBasedRoute'
import {
  clearStoredTokens,
  getStoredTokenStorage,
  getStoredTokens,
  rotateStoredTokens,
  storeTokens,
} from './tokenStorage'

let mock: MockAdapter
const backendError = {
  timestamp: '2026-12-27T12:55:00',
  status: 401,
  error: 'Unauthorized',
  message: 'Invalid email or password.',
  fieldErrors: null,
}

function createStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      patient: patientReducer,
      appointments: appointmentReducer,
      doctor: doctorReducer,
      prescriptions: prescriptionReducer,
      admin: adminReducer,
    },
  })
}

type TestStore = ReturnType<typeof createStore>

let testStore: TestStore

function renderWithStore(
  children: React.ReactNode,
  initialEntry = '/login',
) {
  return render(
    <Provider store={testStore}>
      <ThemeProvider>
        <MemoryRouter initialEntries={[initialEntry]}>{children}</MemoryRouter>
      </ThemeProvider>
    </Provider>,
  )
}

function LocationView() {
  const location = useLocation()
  const requestedPath = (
    location.state as { from?: { pathname?: string } } | null
  )?.from?.pathname
  return (
    <p>
      Current path: {location.pathname}
      {requestedPath ? `; requested: ${requestedPath}` : ''}
    </p>
  )
}

function loginResponse(role: Role) {
  return {
    accessToken: `access-${role.toLowerCase()}`,
    refreshToken: `refresh-${role.toLowerCase()}`,
    tokenType: 'Bearer',
    expiresIn: 900,
    user: {
      id: 10,
      name: 'Test Patient',
      email: 'person@example.test',
      role,
    },
  } as const
}

beforeEach(() => {
  mock = new MockAdapter(axiosInstance)
  localStorage.clear()
  sessionStorage.clear()
  testStore = createStore()
  setAuthSessionCallbacks({
    onTokensRotated: (tokens) => testStore.dispatch(tokensRotated(tokens)),
    onSessionExpired: () => testStore.dispatch(authSessionExpired()),
  })
})

afterEach(() => {
  cleanup()
  mock.restore()
  localStorage.clear()
  sessionStorage.clear()
  setAuthSessionCallbacks({})
})

describe('authentication forms and workflows', () => {
  it.each([
    [Role.PATIENT, true],
    [Role.DOCTOR, false],
    [Role.ADMIN, false],
  ] as const)(
    'routes the backend-returned %s role and persists remember-me=%s',
    async (role, rememberMe) => {
      const user = userEvent.setup()
      const response = loginResponse(role)
      mock.onPost('/auth/login').reply((config) => {
        expect(JSON.parse(config.data as string)).toEqual({
          email: 'person@example.test',
          password: 'Password123',
        })
        return [200, response]
      })

      renderWithStore(
        <Routes>
          <Route
            element={
              <AuthPage mode="login">
                <LoginForm />
              </AuthPage>
            }
            path="/login"
          />
          <Route path="*" element={<LocationView />} />
        </Routes>,
      )

      await user.type(
        screen.getByLabelText('Email address'),
        'person@example.test',
      )
      await user.type(screen.getByLabelText('Password'), 'Password123')
      if (rememberMe) await user.click(screen.getByLabelText('Remember me'))
      await user.click(screen.getByRole('button', { name: 'Sign in' }))

      const dashboard = `/${role.toLowerCase()}/dashboard`
      expect(await screen.findByText(`Current path: ${dashboard}`)).toBeVisible()
      expect(getStoredTokens()).toEqual({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
      })
      expect(getStoredTokenStorage()).toBe(rememberMe ? 'local' : 'session')
    },
  )

  it('shows form validation and does not call registration until valid', async () => {
    const user = userEvent.setup()
    renderWithStore(
      <AuthPage mode="register">
        <RegisterForm />
      </AuthPage>,
      '/register',
    )

    await user.click(
      screen.getByRole('button', { name: 'Create patient account' }),
    )

    expect(await screen.findByText('Enter your full name.')).toBeVisible()
    expect(mock.history.post).toHaveLength(0)
  })

  it('registers only patient fields and omits password confirmation', async () => {
    const user = userEvent.setup()
    mock.onPost('/auth/register').reply((config) => {
      expect(Object.keys(JSON.parse(config.data as string)).sort()).toEqual(
        ['age', 'bloodGroup', 'email', 'name', 'password', 'phone'].sort(),
      )
      return [
        201,
        {
          id: 10,
          name: 'Test Patient',
          email: 'person@example.test',
          role: Role.PATIENT,
          phone: '9876543210',
        },
      ]
    })

    renderWithStore(
      <Routes>
        <Route
          element={
            <AuthPage mode="register">
              <RegisterForm />
            </AuthPage>
          }
          path="/register"
        />
        <Route path="/login" element={<LocationView />} />
      </Routes>,
      '/register',
    )

    await user.type(screen.getByLabelText('Full name'), 'Test Patient')
    await user.type(
      screen.getByLabelText('Email address'),
      'person@example.test',
    )
    await user.type(screen.getByLabelText('Password'), 'Password123')
    await user.type(screen.getByLabelText('Confirm password'), 'Password123')
    await user.type(screen.getByLabelText('Phone number'), '9876543210')
    await user.type(screen.getByLabelText('Age'), '24')
    await user.type(screen.getByLabelText('Blood group'), 'O+')
    await user.click(
      screen.getByRole('button', { name: 'Create patient account' }),
    )

    expect(await screen.findByText('Current path: /login')).toBeVisible()
  })

  it('validates password confirmation before sending registration', async () => {
    const user = userEvent.setup()
    renderWithStore(
      <AuthPage mode="register">
        <RegisterForm />
      </AuthPage>,
      '/register',
    )

    await user.type(screen.getByLabelText('Full name'), 'Test Patient')
    await user.type(
      screen.getByLabelText('Email address'),
      'person@example.test',
    )
    await user.type(screen.getByLabelText('Password'), 'Password123')
    await user.type(screen.getByLabelText('Confirm password'), 'Different123')
    await user.type(screen.getByLabelText('Phone number'), '9876543210')
    await user.type(screen.getByLabelText('Age'), '24')
    await user.type(screen.getByLabelText('Blood group'), 'O+')
    await user.click(
      screen.getByRole('button', { name: 'Create patient account' }),
    )

    expect(await screen.findByText('Passwords do not match.')).toBeVisible()
    expect(mock.history.post).toHaveLength(0)
  })

  it('displays backend registration field errors under the matching field', async () => {
    const user = userEvent.setup()
    mock.onPost('/auth/register').reply(400, {
      timestamp: '2026-12-27T12:55:00',
      status: 400,
      error: 'Validation Failed',
      message: 'One or more fields are invalid.',
      fieldErrors: { phone: 'Phone number is already registered.' },
    })
    renderWithStore(
      <AuthPage mode="register">
        <RegisterForm />
      </AuthPage>,
      '/register',
    )

    await user.type(screen.getByLabelText('Full name'), 'Test Patient')
    await user.type(
      screen.getByLabelText('Email address'),
      'person@example.test',
    )
    await user.type(screen.getByLabelText('Password'), 'Password123')
    await user.type(screen.getByLabelText('Confirm password'), 'Password123')
    await user.type(screen.getByLabelText('Phone number'), '9876543210')
    await user.type(screen.getByLabelText('Age'), '24')
    await user.type(screen.getByLabelText('Blood group'), 'O+')
    await user.click(
      screen.getByRole('button', { name: 'Create patient account' }),
    )

    expect(
      await screen.findByText('Phone number is already registered.'),
    ).toBeVisible()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'One or more fields are invalid.',
    )
  })

  it('shows backend login errors without attempting token refresh', async () => {
    const user = userEvent.setup()
    mock.onPost('/auth/login').reply(401, backendError)
    renderWithStore(
      <AuthPage mode="login">
        <LoginForm />
      </AuthPage>,
    )

    await user.type(
      screen.getByLabelText('Email address'),
      'person@example.test',
    )
    await user.type(screen.getByLabelText('Password'), 'WrongPass123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid email or password.',
    )
    expect(mock.history.post.map((request) => request.url)).toEqual([
      '/auth/login',
    ])
    expect(getStoredTokens()).toBeNull()
  })
})

describe('token storage and refresh handling', () => {
  it('keeps rotated tokens in the selected remember-me storage', () => {
    storeTokens({ accessToken: 'old-access', refreshToken: 'old-refresh' }, true)
    rotateStoredTokens({
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
    })

    expect(localStorage.length).toBe(1)
    expect(sessionStorage.length).toBe(0)
    expect(getStoredTokens()).toEqual({
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
    })
  })

  it('restores the current user and handles an expired access token', async () => {
    storeTokens({ accessToken: 'expired-access', refreshToken: 'old-refresh' }, false)
    const user = loginResponse(Role.PATIENT).user
    mock.onGet('/auth/me').replyOnce(401, backendError)
    mock.onGet('/auth/me').reply((config) => {
      expect(AxiosHeaders.from(config.headers).get('Authorization')).toBe(
        'Bearer rotated-access',
      )
      return [200, user]
    })
    mock.onPost('/auth/refresh').reply(200, {
      accessToken: 'rotated-access',
      refreshToken: 'rotated-refresh',
      tokenType: 'Bearer',
      expiresIn: 900,
    })

    await testStore.dispatch(initializeAuth()).unwrap()

    expect(testStore.getState().auth.user).toEqual(user)
    expect(testStore.getState().auth.status).toBe('authenticated')
    expect(testStore.getState().auth.refreshToken).toBe('rotated-refresh')
    expect(getStoredTokens()).toEqual({
      accessToken: 'rotated-access',
      refreshToken: 'rotated-refresh',
    })
  })

  it('shares one refresh request across simultaneous 401 responses', async () => {
    storeTokens({ accessToken: 'expired-access', refreshToken: 'old-refresh' }, true)
    mock.restore()
    mock = new MockAdapter(axiosInstance, { delayResponse: 20 })
    const replyForProtectedResource = (
      config: AxiosRequestConfig,
    ): [number, unknown] =>
      AxiosHeaders.from(config.headers).get('Authorization') === 'Bearer rotated-access'
        ? [200, { ok: true }]
        : [401, backendError]
    mock.onGet('/private/one').reply(replyForProtectedResource)
    mock.onGet('/private/two').reply(replyForProtectedResource)
    mock.onPost('/auth/refresh').reply(200, {
      accessToken: 'rotated-access',
      refreshToken: 'rotated-refresh',
      tokenType: 'Bearer',
      expiresIn: 900,
    })

    const responses = await Promise.all([
      axiosInstance.get('/private/one'),
      axiosInstance.get('/private/two'),
    ])

    expect(responses.map(({ data }) => data.ok)).toEqual([true, true])
    expect(
      mock.history.post.filter(({ url }) => url === '/auth/refresh'),
    ).toHaveLength(1)
    expect(getStoredTokens()?.refreshToken).toBe('rotated-refresh')
    expect(testStore.getState().auth.refreshToken).toBe('rotated-refresh')
  })

  it('clears the session after refresh failure', async () => {
    storeTokens({ accessToken: 'expired-access', refreshToken: 'revoked-refresh' }, true)
    mock.onGet('/private/resource').reply(401, backendError)
    mock.onPost('/auth/refresh').reply(401, backendError)

    await expect(axiosInstance.get('/private/resource')).rejects.toBeDefined()

    expect(getStoredTokens()).toBeNull()
    expect(testStore.getState().auth.status).toBe('unauthenticated')
  })

  it('preserves auth on a refresh server error', async () => {
    const response = loginResponse(Role.PATIENT)
    storeTokens(
      {
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
      },
      true,
    )
    testStore.dispatch(
      loginUser.fulfilled(response, 'preloaded-login', {
        email: response.user.email,
        password: 'Password123',
        rememberMe: true,
      }),
    )
    mock.onGet('/private/resource').reply(401, backendError)
    mock.onPost('/auth/refresh').reply(500, {
      ...backendError,
      status: 500,
      error: 'Internal Server Error',
      message: 'Refresh service unavailable.',
    })

    await expect(axiosInstance.get('/private/resource')).rejects.toMatchObject({
      status: 500,
    })

    expect(getStoredTokens()).not.toBeNull()
    expect(testStore.getState().auth.status).toBe('authenticated')
  })

  it('keeps tokens and exposes a retryable state when session verification returns 500', async () => {
    storeTokens({ accessToken: 'access', refreshToken: 'refresh' }, true)
    mock.onGet('/auth/me').replyOnce(500, {
      ...backendError,
      status: 500,
      error: 'Internal Server Error',
      message: 'User service unavailable.',
    })
    mock.onGet('/auth/me').reply(200, loginResponse(Role.PATIENT).user)

    await expect(
      testStore.dispatch(initializeAuth()).unwrap(),
    ).rejects.toMatchObject({ status: 500, sessionAvailable: true })
    expect(testStore.getState().auth.status).toBe('restoreFailed')
    expect(getStoredTokens()).not.toBeNull()

    testStore.dispatch(retryAuthInitialization())
    await testStore.dispatch(initializeAuth()).unwrap()
    expect(testStore.getState().auth.status).toBe('authenticated')
  })

  it('does not refresh or clear tokens on 403', async () => {
    storeTokens({ accessToken: 'access', refreshToken: 'refresh' }, true)
    mock.onGet('/private/resource').reply(403, {
      ...backendError,
      status: 403,
      error: 'Forbidden',
      message: 'Permission denied.',
    })

    await expect(axiosInstance.get('/private/resource')).rejects.toBeDefined()

    expect(mock.history.post).toHaveLength(0)
    expect(getStoredTokens()).not.toBeNull()
  })

  it('revokes the refresh token before clearing local credentials on logout', async () => {
    storeTokens({ accessToken: 'access', refreshToken: 'refresh' }, true)
    mock.onPost('/auth/logout').reply((config) => {
      expect(JSON.parse(config.data as string)).toEqual({
        refreshToken: 'refresh',
      })
      expect(config.headers?.Authorization).toBe('Bearer access')
      return [200, { message: 'Logged out successfully.' }]
    })

    await testStore.dispatch(logoutUser()).unwrap()

    expect(getStoredTokens()).toBeNull()
    expect(testStore.getState().auth.status).toBe('unauthenticated')
  })

  it('clears local credentials even if backend logout fails', async () => {
    storeTokens({ accessToken: 'access', refreshToken: 'refresh' }, false)
    mock.onPost('/auth/logout').reply(500, {
      ...backendError,
      status: 500,
      error: 'Internal Server Error',
      message: 'Service unavailable.',
    })

    await expect(testStore.dispatch(logoutUser()).unwrap()).rejects.toMatchObject({
      message: 'Service unavailable.',
    })

    expect(getStoredTokens()).toBeNull()
    expect(testStore.getState().auth.status).toBe('unauthenticated')
  })

  it('shows the authenticated name and runs logout from the profile menu', async () => {
    const user = userEvent.setup()
    const response = loginResponse(Role.PATIENT)
    storeTokens(
      {
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
      },
      false,
    )
    testStore.dispatch(
      loginUser.fulfilled(response, 'preloaded-login', {
        email: response.user.email,
        password: 'Password123',
        rememberMe: false,
      }),
    )
    mock.onPost('/auth/logout').reply(200, {
      message: 'Logged out successfully.',
    })

    renderWithStore(
      <Routes>
        <Route element={<PatientLayout />} path="/patient">
          <Route element={<p>Patient dashboard</p>} path="dashboard" />
        </Route>
        <Route path="/login" element={<LocationView />} />
      </Routes>,
      '/patient/dashboard',
    )

    await user.click(screen.getByRole('button', { name: /Test Patient/ }))
    await user.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(await screen.findByText('Current path: /login')).toBeVisible()
    expect(mock.history.post.map((request) => request.url)).toContain(
      '/auth/logout',
    )
    expect(testStore.getState().auth.status).toBe('unauthenticated')
    expect(getStoredTokens()).toBeNull()
  })
})

describe('route authorization', () => {
  it('sends unauthenticated users to login and preserves the requested route', async () => {
    testStore.dispatch(authSessionExpired())
    renderWithStore(
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route
            element={<RoleBasedRoute allowedRoles={[Role.PATIENT]} />}
            path="/patient/dashboard"
          >
            <Route element={<p>Patient dashboard</p>} index />
          </Route>
        </Route>
        <Route path="/login" element={<LocationView />} />
      </Routes>,
      '/patient/dashboard',
    )

    expect(
      await screen.findByText(
        'Current path: /login; requested: /patient/dashboard',
      ),
    ).toBeVisible()
  })

  it('redirects users away from a different role portal', async () => {
    const response = loginResponse(Role.PATIENT)
    testStore.dispatch(
      loginUser.fulfilled(response, 'preloaded-login', {
        email: response.user.email,
        password: 'Password123',
        rememberMe: false,
      }),
    )
    renderWithStore(
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route element={<RoleBasedRoute allowedRoles={[Role.PATIENT]} />}>
            <Route
              element={<p>Patient dashboard</p>}
              path="/patient/dashboard"
            />
          </Route>
          <Route element={<RoleBasedRoute allowedRoles={[Role.DOCTOR]} />}>
            <Route
              element={<p>Doctor dashboard</p>}
              path="/doctor/dashboard"
            />
          </Route>
        </Route>
      </Routes>,
      '/doctor/dashboard',
    )

    expect(await screen.findByText('Patient dashboard')).toBeVisible()
    expect(screen.queryByText('Doctor dashboard')).not.toBeInTheDocument()
  })

  it('redirects authenticated users away from public auth pages', async () => {
    const response = loginResponse(Role.ADMIN)
    testStore.dispatch(
      loginUser.fulfilled(response, 'preloaded-login', {
        email: response.user.email,
        password: 'Password123',
        rememberMe: false,
      }),
    )
    renderWithStore(
      <Routes>
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<p>Login form</p>} />
        </Route>
        <Route path="/admin/dashboard" element={<p>Admin dashboard</p>} />
      </Routes>,
    )

    await waitFor(() =>
      expect(screen.getByText('Admin dashboard')).toBeVisible(),
    )
    expect(screen.queryByText('Login form')).not.toBeInTheDocument()
  })

  it('clears both storage areas on explicit credential cleanup', () => {
    storeTokens({ accessToken: 'local-access', refreshToken: 'local-refresh' }, true)
    storeTokens({ accessToken: 'session-access', refreshToken: 'session-refresh' }, false)
    clearStoredTokens()

    expect(getStoredTokens()).toBeNull()
    expect(localStorage.length).toBe(0)
    expect(sessionStorage.length).toBe(0)
  })
})
