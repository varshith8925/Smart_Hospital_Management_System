import { configureStore } from '@reduxjs/toolkit'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MockAdapter from 'axios-mock-adapter'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axiosInstance, setAuthSessionCallbacks } from '../../api/axiosInstance'
import { ProtectedRoute } from '../auth/routes/ProtectedRoute'
import { RoleBasedRoute } from '../auth/routes/RoleBasedRoute'
import {
  authReducer,
  authSessionExpired,
  initializeAuth,
  loginUser,
  tokensRotated,
} from '../auth/authSlice'
import { Role } from '../../types'
import {
  clearStoredTokens,
  getStoredTokens,
  storeTokens,
} from '../auth/tokenStorage'
import { patientReducer } from './patientSlice'
import { appointmentReducer } from '../appointments/appointmentSlice'
import { doctorReducer } from '../doctor/doctorSlice'
import { prescriptionReducer } from '../prescriptions/prescriptionSlice'
import { adminReducer } from '../admin/adminSlice'
import { fetchDoctors } from './patientSlice'
import { doctorApi } from './api/doctorApi'
import { DepartmentsPage } from './pages/DepartmentsPage'
import { DoctorsPage } from './pages/DoctorsPage'
import { DoctorDetailsPage } from './pages/DoctorDetailsPage'
import { PatientDashboard } from './pages/PatientDashboard'
import { AvailabilityCalendar } from './components/AvailabilityCalendar'
import { availabilityApi } from './api/availabilityApi'
import type { DoctorAvailability } from './types/availabilityTypes'
import { getLocalDateString } from '../../utils/localDate'

const departments = [
  { id: 4, name: 'Cardiology', description: 'Heart and vascular care' },
  { id: 7, name: 'Pediatrics', description: 'Child healthcare' },
]

const doctors = [
  {
    doctorId: 12,
    userId: 21,
    name: 'Dr. Mira Shah',
    email: 'mira@example.test',
    departmentId: 4,
    departmentName: 'Cardiology',
    specialization: 'Cardiologist',
    consultationFee: 500,
    slotDurationMins: 30,
    active: true,
  },
  {
    doctorId: 13,
    userId: 22,
    name: 'Dr. Sam Lee',
    email: 'sam@example.test',
    departmentId: 7,
    departmentName: 'Pediatrics',
    specialization: 'Pediatric Specialist',
    consultationFee: 400,
    slotDurationMins: 20,
    active: false,
  },
]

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

let mock: MockAdapter
let testStore: TestStore

function renderWithStore(
  children: React.ReactNode,
  initialEntry = '/patient/departments',
) {
  return render(
    <Provider store={testStore}>
      <MemoryRouter initialEntries={[initialEntry]}>{children}</MemoryRouter>
    </Provider>,
  )
}

function authenticateAs(role: Role) {
  const user = {
    id: 33,
    name: 'Test User',
    email: 'test@example.test',
    role,
  }
  testStore.dispatch(
    loginUser.fulfilled(
      {
        accessToken: 'test-access',
        refreshToken: 'test-refresh',
        tokenType: 'Bearer',
        expiresIn: 900,
        user,
      },
      'test-login',
      {
        email: user.email,
        password: 'not-used',
        rememberMe: false,
      },
    ),
  )
  storeTokens({ accessToken: 'test-access', refreshToken: 'test-refresh' }, false)
}

function LocationView() {
  const location = useLocation()
  return <p>Location: {location.pathname}{location.search}</p>
}

function availability(
  date: string,
  values: DoctorAvailability['slots'] = [],
  onLeave = false,
): DoctorAvailability {
  return { doctorId: 12, date, onLeave, slots: values }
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
  vi.restoreAllMocks()
  clearStoredTokens()
  setAuthSessionCallbacks({})
})

describe('patient department and doctor discovery', () => {
  it('greets the authenticated patient and shows API-backed discovery placeholders', async () => {
    mock.onGet('/doctors').reply(200, doctors)
    authenticateAs(Role.PATIENT)
    renderWithStore(<PatientDashboard />, '/patient/dashboard')

    expect(await screen.findByText('Welcome back, Test User')).toBeVisible()
    expect(screen.getByText('Doctor discovery')).toBeVisible()
    expect(screen.getByText('Dr. Mira Shah')).toBeVisible()
    expect(screen.getByText('No appointments yet')).toBeVisible()
  })

  it('loads departments from the public endpoint and supports name search', async () => {
    mock.onGet('/departments').reply(200, departments)
    renderWithStore(<DepartmentsPage />)

    expect(await screen.findByText('Cardiology')).toBeVisible()
    expect(mock.history.get.map((request) => request.url)).toEqual([
      '/departments',
    ])

    await userEvent.type(screen.getByLabelText('Search departments'), 'pedi')
    expect(screen.getByText('Pediatrics')).toBeVisible()
    expect(screen.queryByText('Cardiology')).not.toBeInTheDocument()
  })

  it('routes department selection to the documented doctor filter query', async () => {
    const user = userEvent.setup()
    mock.onGet('/departments').reply(200, departments)
    renderWithStore(
      <Routes>
        <Route element={<DepartmentsPage />} path="/patient/departments" />
        <Route element={<LocationView />} path="/patient/doctors" />
      </Routes>,
    )

    await user.click(
      await screen.findByRole('link', {
        name: 'View doctors in Cardiology',
      }),
    )
    expect(await screen.findByText('Location: /patient/doctors?departmentId=4')).toBeVisible()
  })

  it('requests doctors by the selected department and filters by name or specialty', async () => {
    mock.onGet('/doctors', { params: { departmentId: 4 } }).reply(200, doctors.slice(0, 1))
    renderWithStore(<DoctorsPage />, '/patient/doctors?departmentId=4')

    expect(await screen.findByText('Dr. Mira Shah')).toBeVisible()
    expect(mock.history.get[0]?.params).toEqual({ departmentId: 4 })

    await userEvent.type(screen.getByLabelText('Search doctors'), 'cardio')
    expect(screen.getByText('Dr. Mira Shah')).toBeVisible()
    await userEvent.clear(screen.getByLabelText('Search doctors'))
    await userEvent.type(screen.getByLabelText('Search doctors'), 'no match')
    expect(screen.getByText('No matching doctors')).toBeVisible()
  })

  it('shows inactive status and updates department requests from the filter', async () => {
    const user = userEvent.setup()
    mock.onGet('/departments').reply(200, departments)
    mock.onGet('/doctors').reply(200, doctors)
    mock.onGet('/doctors', { params: { departmentId: 7 } }).reply(200, doctors.slice(1))
    renderWithStore(<DoctorsPage />)

    expect(await screen.findByText('Dr. Sam Lee')).toBeVisible()
    expect(screen.getByText('Inactive')).toBeVisible()
    await user.selectOptions(screen.getByLabelText('Department'), '7')
    await waitFor(() =>
      expect(mock.history.get.some((request) =>
        request.url === '/doctors' && request.params?.departmentId === 7,
      )).toBe(true),
    )
    expect(await screen.findByText('Dr. Sam Lee')).toBeVisible()
  })

  it('does not let an older department-filter response replace the newest results', async () => {
    const pending: Array<{
      departmentId: number | undefined
      resolve: (result: typeof doctors) => void
    }> = []
    vi.spyOn(doctorApi, 'getDoctors').mockImplementation(
      (departmentId) =>
        new Promise((resolve) => {
          pending.push({ departmentId, resolve })
        }),
    )

    const olderRequest = testStore.dispatch(fetchDoctors(4))
    const newerRequest = testStore.dispatch(fetchDoctors(7))
    await waitFor(() => expect(pending).toHaveLength(2))
    pending[1]?.resolve([doctors[1]!])
    await newerRequest
    pending[0]?.resolve([doctors[0]!])
    await olderRequest

    expect(testStore.getState().patient.doctors.items).toEqual([doctors[1]])
    expect(testStore.getState().patient.doctors.requestedDepartmentId).toBe(7)
  })

  it('renders department loading, empty, and retryable error states', async () => {
    mock.onGet('/departments').replyOnce(500, {
      timestamp: '2026-12-27T12:55:00',
      status: 500,
      error: 'Internal Server Error',
      message: 'Department service unavailable.',
      fieldErrors: null,
    })
    mock.onGet('/departments').reply(200, [])
    renderWithStore(<DepartmentsPage />)

    expect(await screen.findByText('Departments could not be loaded')).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('No departments available')).toBeVisible()
  })
})

describe('doctor details and availability', () => {
  it('fetches the doctor list for a direct URL and requests date-based slots', async () => {
    const user = userEvent.setup()
    mock.onGet('/doctors').reply(200, doctors)
    mock.onGet('/doctors/12/slots', { params: { date: '2099-01-01' } }).reply(
      200,
      availability('2099-01-01', [
        { startTime: '09:00', endTime: '09:30', available: true },
        { startTime: '09:30', endTime: '10:00', available: false },
      ]),
    )
    renderWithStore(
      <Routes>
        <Route element={<DoctorDetailsPage />} path="/patient/doctors/:doctorId" />
      </Routes>,
      '/patient/doctors/12',
    )

    expect(await screen.findAllByText('Dr. Mira Shah')).toHaveLength(2)
    fireEvent.change(screen.getByLabelText('Appointment date'), {
      target: { value: '2099-01-01' },
    })
    expect(await screen.findByRole('button', { name: /09:00/ })).toBeEnabled()
    expect(
      screen.getByRole('button', { name: /09:30\s+–\s+10:00/ }),
    ).toBeDisabled()
    expect(mock.history.get.some((request) =>
      request.url === '/doctors/12/slots' &&
      request.params?.date === '2099-01-01',
    )).toBe(true)

    await user.click(screen.getByRole('button', { name: /09:00/ }))
    expect(screen.getByText(/This is a selection only; it has not been booked/)).toBeVisible()
    expect(mock.history.post).toHaveLength(0)
  })

  it('shows the on-leave message and does not offer slot selection', async () => {
    mock.onGet('/doctors/12/slots', { params: { date: '2099-01-02' } }).reply(
      200,
      availability(
        '2099-01-02',
        [{ startTime: '09:00', endTime: '09:30', available: true }],
        true,
      ),
    )
    renderWithStore(<AvailabilityCalendar doctorId={12} />)
    fireEvent.change(screen.getByLabelText('Appointment date'), {
      target: { value: '2099-01-02' },
    })
    expect(await screen.findByText(/This doctor is on leave on 2099-01-02/)).toBeVisible()
    expect(screen.queryByRole('button', { name: /09:00/ })).not.toBeInTheDocument()
  })

  it('rejects past dates and uses local calendar dates without UTC conversion', async () => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const value = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`
    renderWithStore(<AvailabilityCalendar doctorId={12} />)
    const dateInput = screen.getByLabelText('Appointment date')

    expect(dateInput).toHaveAttribute('min', getLocalDateString())
    fireEvent.change(dateInput, { target: { value } })
    expect(dateInput).toHaveValue('')
    expect(mock.history.get).toHaveLength(0)
  })

  it('shows clear empty and retryable availability error states', async () => {
    mock.onGet('/doctors/12/slots', { params: { date: '2099-01-03' } }).replyOnce(200, availability('2099-01-03'))
    mock.onGet('/doctors/12/slots', { params: { date: '2099-01-04' } }).replyOnce(503, {
      timestamp: '2026-12-27T12:55:00',
      status: 500,
      error: 'Internal Server Error',
      message: 'Availability unavailable.',
      fieldErrors: null,
    })
    mock.onGet('/doctors/12/slots', { params: { date: '2099-01-04' } }).reply(
      200,
      availability('2099-01-04'),
    )
    renderWithStore(<AvailabilityCalendar doctorId={12} />)

    fireEvent.change(screen.getByLabelText('Appointment date'), {
      target: { value: '2099-01-03' },
    })
    expect(await screen.findByText('No slots available')).toBeVisible()
    fireEvent.change(screen.getByLabelText('Appointment date'), {
      target: { value: '2099-01-04' },
    })
    expect(await screen.findByText('Availability could not be loaded')).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('No slots available')).toBeVisible()
  })

  it('ignores an older date response when a newer date has been selected', async () => {
    const requests: Array<{
      date: string
      resolve: (response: DoctorAvailability) => void
    }> = []
    vi.spyOn(availabilityApi, 'getDoctorSlots').mockImplementation(
      (_doctorId, date) =>
        new Promise<DoctorAvailability>((resolve) => {
          requests.push({ date, resolve })
        }),
    )
    renderWithStore(<AvailabilityCalendar doctorId={12} />)

    fireEvent.change(screen.getByLabelText('Appointment date'), {
      target: { value: '2099-01-05' },
    })
    await waitFor(() => expect(requests).toHaveLength(1))
    fireEvent.change(screen.getByLabelText('Appointment date'), {
      target: { value: '2099-01-06' },
    })
    await waitFor(() => expect(requests).toHaveLength(2))

    requests[1]?.resolve(
      availability('2099-01-06', [
        { startTime: '10:00', endTime: '10:30', available: true },
      ]),
    )
    expect(await screen.findByRole('button', { name: /10:00/ })).toBeVisible()
    requests[0]?.resolve(
      availability('2099-01-05', [
        { startTime: '08:00', endTime: '08:30', available: true },
      ]),
    )
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /08:00/ })).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: /10:00/ })).toBeVisible()
    })
  })

  it('keeps public browsing requests from attaching tokens or refreshing on 401', async () => {
    storeTokens({ accessToken: 'expired', refreshToken: 'revoked' }, true)
    mock.onGet('/departments').reply((config) => {
      expect(config.headers?.Authorization).toBeUndefined()
      return [401, {
        timestamp: '2026-12-27T12:55:00',
        status: 401,
        error: 'Unauthorized',
        message: 'Unavailable.',
        fieldErrors: null,
      }]
    })
    renderWithStore(<DepartmentsPage />)

    expect(await screen.findByText('Departments could not be loaded')).toBeVisible()
    expect(mock.history.post).toHaveLength(0)
    expect(getStoredTokens()).not.toBeNull()
  })
})

describe('patient route access', () => {
  function ProtectedPatientRoutes() {
    return (
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route element={<RoleBasedRoute allowedRoles={[Role.PATIENT]} />}>
            <Route element={<p>Patient-only route</p>} path="/patient/private" />
          </Route>
        </Route>
        <Route element={<LocationView />} path="*" />
      </Routes>
    )
  }

  it('redirects unauthenticated users to login while retaining their target', async () => {
    testStore.dispatch(initializeAuth.fulfilled(null, 'restore-none', undefined))
    renderWithStore(<ProtectedPatientRoutes />, '/patient/private')

    expect(await screen.findByText('Location: /login')).toBeVisible()
  })

  it('allows patients and redirects other roles to their own dashboard', async () => {
    authenticateAs(Role.PATIENT)
    const { rerender } = renderWithStore(
      <ProtectedPatientRoutes />,
      '/patient/private',
    )
    expect(screen.getByText('Patient-only route')).toBeVisible()

    authenticateAs(Role.DOCTOR)
    rerender(
      <Provider store={testStore}>
        <MemoryRouter initialEntries={['/patient/private']}>
          <ProtectedPatientRoutes />
        </MemoryRouter>
      </Provider>,
    )
    expect(await screen.findByText('Location: /doctor/dashboard')).toBeVisible()
  })
})
