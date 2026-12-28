import { configureStore } from '@reduxjs/toolkit'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MockAdapter from 'axios-mock-adapter'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { axiosInstance } from '../../api/axiosInstance'
import { ThemeProvider } from '../../context/ThemeProvider'
import { appointmentReducer } from '../appointments/appointmentSlice'
import { authReducer, loginUser } from '../auth/authSlice'
import { RoleBasedRoute } from '../auth/routes/RoleBasedRoute'
import { doctorReducer } from '../doctor/doctorSlice'
import { patientReducer } from '../patient/patientSlice'
import { prescriptionReducer } from '../prescriptions/prescriptionSlice'
import { Role, LeaveStatus } from '../../types'
import { clearStoredTokens } from '../auth/tokenStorage'
import { adminReducer } from './adminSlice'
import { AdminAppointmentReschedulePage } from './pages/AdminAppointmentReschedulePage'
import { AdminDashboardPage } from './pages/AdminDashboardPage'
import { AdminDoctorCreatePage } from './pages/AdminDoctorCreatePage'
import { AdminDoctorsPage } from './pages/AdminDoctorsPage'
import { AdminLeavesPage } from './pages/AdminLeavesPage'
import { getLocalDateString } from '../../utils/localDate'
import type { Doctor } from '../patient/types/doctorTypes'

const doctor: Doctor = {
  doctorId: 3,
  userId: 5,
  name: 'Dr. Ananya Rao',
  email: 'ananya@hospital.test',
  departmentId: 1,
  departmentName: 'Cardiology',
  specialization: 'Interventional Cardiologist',
  consultationFee: 500,
  slotDurationMins: 30,
  active: true,
}

function dateAfter(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return getLocalDateString(date)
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

let mock: MockAdapter
let testStore: TestStore

function authenticateAs(role: Role = Role.ADMIN) {
  testStore.dispatch(
    loginUser.fulfilled(
      {
        accessToken: 'test-access-token',
        refreshToken: 'test-refresh-token',
        tokenType: 'Bearer',
        expiresIn: 900,
        user: {
          id: 10,
          name: 'Admin User',
          email: 'admin@hospital.test',
          role,
        },
      },
      'test-login',
      { email: 'admin@hospital.test', password: 'password', rememberMe: true },
    ),
  )
}

function renderPage(
  element: React.ReactNode,
  initialEntry = '/admin',
) {
  return render(
    <Provider store={testStore}>
      <ThemeProvider>
        <MemoryRouter initialEntries={[initialEntry]}>{element}</MemoryRouter>
      </ThemeProvider>
    </Provider>,
  )
}

function renderProtectedAdminRoute(initialEntry = '/admin/doctors') {
  return render(
    <Provider store={testStore}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route
            element={<RoleBasedRoute allowedRoles={[Role.ADMIN]} />}
          >
            <Route
              element={<div>Admin-only content</div>}
              path="/admin/doctors"
            />
          </Route>
          <Route
            element={<div>Doctor dashboard</div>}
            path="/doctor/dashboard"
          />
          <Route element={<div>Login page</div>} path="/login" />
        </Routes>
      </MemoryRouter>
    </Provider>,
  )
}

beforeEach(() => {
  mock = new MockAdapter(axiosInstance)
  testStore = createStore()
  clearStoredTokens()
})

afterEach(() => {
  cleanup()
  mock.restore()
  clearStoredTokens()
})

describe('admin dashboard', () => {
  it('loads contract summary values and empty chart states', async () => {
    mock.onGet('/admin/dashboard/summary').reply(200, {
      totalDoctors: 8,
      totalPatients: 120,
      totalAppointments: 44,
      pendingLeaveRequests: 2,
      totalRevenue: 12500,
      visitsByDepartment: [],
      visitsByDoctor: [],
    })

    renderPage(<AdminDashboardPage />)

    expect(await screen.findByText('Total doctors')).toBeInTheDocument()
    expect(screen.getByText('8')).toBeInTheDocument()
    expect(screen.getByText('No department visits')).toBeInTheDocument()
    expect(screen.getByText('No doctor visits')).toBeInTheDocument()
    expect(mock.history.get[0]?.url).toBe('/admin/dashboard/summary')
  })
})

describe('admin doctor management', () => {
  it('searches doctors and confirms a status update', async () => {
    const user = userEvent.setup()
    mock.onGet('/admin/doctors').reply(200, [
      doctor,
      { ...doctor, doctorId: 4, name: 'Dr. Mira Shah', active: false },
    ])
    mock.onPut('/admin/doctors/3/status').reply(200)

    renderPage(<AdminDoctorsPage />)

    expect(await screen.findByText('Dr. Ananya Rao')).toBeInTheDocument()
    await user.type(
      screen.getByRole('textbox', { name: 'Search doctors' }),
      'Mira',
    )
    expect(screen.getByText('Dr. Mira Shah')).toBeInTheDocument()
    expect(screen.queryByText('Dr. Ananya Rao')).not.toBeInTheDocument()

    await user.clear(screen.getByRole('textbox', { name: 'Search doctors' }))
    await user.click(screen.getAllByRole('button', { name: 'Deactivate' })[0])
    await user.click(screen.getByRole('button', { name: 'Confirm' }))

    await waitFor(() =>
      expect(mock.history.put).toHaveLength(1),
    )
    expect(mock.history.put[0]?.url).toBe('/admin/doctors/3/status')
    expect(JSON.parse(mock.history.put[0]!.data)).toEqual({ active: false })
  })

  it('validates doctor creation and submits only contract fields', async () => {
    const user = userEvent.setup()
    mock.onGet('/departments').reply(200, [
      { id: 1, name: 'Cardiology', description: 'Heart and vascular care' },
    ])
    mock.onPost('/admin/doctors').reply(201)

    renderPage(<AdminDoctorCreatePage />)

    await screen.findByRole('button', { name: 'Create doctor account' })
    await user.click(screen.getByRole('button', { name: 'Create doctor account' }))
    expect(await screen.findByText("Enter the doctor's name.")).toBeInTheDocument()
    expect(mock.history.post).toHaveLength(0)

    await user.type(screen.getByLabelText(/^Full name/), 'Dr. Ananya Rao')
    await user.type(
      screen.getByLabelText(/^Email address/),
      'ananya@hospital.test',
    )
    await user.type(
      screen.getByLabelText(/^Temporary password/),
      'StrongPass123',
    )
    await user.type(screen.getByLabelText(/^Phone number/), '9876543210')
    await user.selectOptions(screen.getByLabelText(/^Department/), '1')
    await user.type(
      screen.getByLabelText(/^Specialization/),
      'Cardiologist',
    )
    await user.type(
      screen.getByLabelText(/^Consultation fee \(INR\)/),
      '500',
    )
    await user.type(
      screen.getByLabelText(/^Appointment slot duration \(minutes\)/),
      '30',
    )
    await user.type(screen.getByLabelText(/^Monthly leave limit/), '2')
    await user.click(screen.getByRole('button', { name: 'Create doctor account' }))

    await waitFor(() => expect(mock.history.post).toHaveLength(1))
    expect(JSON.parse(mock.history.post[0]!.data)).toEqual({
      name: 'Dr. Ananya Rao',
      email: 'ananya@hospital.test',
      password: 'StrongPass123',
      phone: '9876543210',
      departmentId: 1,
      specialization: 'Cardiologist',
      consultationFee: 500,
      slotDurationMins: 30,
      monthlyLeaveLimit: 2,
    })
  })
})

describe('admin leave management', () => {
  it('shows a backend conflict when a leave rejection fails', async () => {
    const user = userEvent.setup()
    mock.onGet('/admin/leaves', { params: { status: LeaveStatus.PENDING } }).reply(
      200,
      [
        {
          id: 22,
          doctorId: 3,
          doctorName: doctor.name,
          departmentName: doctor.departmentName,
          startDate: '2026-12-30',
          endDate: '2026-12-31',
          reason: 'Personal leave',
          status: LeaveStatus.PENDING,
          adminComment: null,
          monthlyLeavesUsed: 1,
          monthlyLeaveLimit: 4,
          conflictingAppointmentCount: 1,
        },
      ],
    )
    mock.onPut('/admin/leaves/22/decision').reply(409, {
      timestamp: '2026-12-27T12:55:00',
      status: 409,
      error: 'Conflict',
      message: 'Leave request has already been processed.',
      fieldErrors: null,
    })

    renderPage(<AdminLeavesPage />)

    expect(await screen.findByText(doctor.name)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reject' }))
    await user.type(
      screen.getByRole('textbox', { name: 'Admin comment' }),
      'Staffing conflict',
    )
    await user.click(screen.getByRole('button', { name: 'Reject request' }))

    expect(
      await screen.findByText('Leave request has already been processed.'),
    ).toBeInTheDocument()
    expect(mock.history.put[0]?.url).toBe('/admin/leaves/22/decision')
    expect(JSON.parse(mock.history.put[0]!.data)).toEqual({
      status: LeaveStatus.REJECTED,
      adminComment: 'Staffing conflict',
    })
  })
})

describe('admin appointment rescheduling', () => {
  it('submits only an API-confirmed slot after review', async () => {
    const user = userEvent.setup()
    const newDate = dateAfter(2)
    mock.onGet('/admin/doctors').reply(200, [doctor])
    mock
      .onGet('/doctors/3/slots', { params: { date: newDate } })
      .reply(200, {
        doctorId: 3,
        date: newDate,
        onLeave: false,
        slots: [
          { startTime: '09:00', endTime: '09:30', available: true },
          { startTime: '09:30', endTime: '10:00', available: false },
        ],
      })
    mock.onPut(`/admin/appointments/81/reschedule`).reply(200)

    renderPage(<AdminAppointmentReschedulePage />)

    await user.type(await screen.findByLabelText('Appointment ID'), '81')
    await user.selectOptions(await screen.findByLabelText('New doctor'), '3')
    fireEvent.change(await screen.findByLabelText('New appointment date'), {
      target: { value: newDate },
    })

    const availableSlot = await screen.findByRole('button', {
      name: /09:00/,
    })
    const unavailableSlot = screen.getByRole('button', {
      name: /Unavailable/,
    })
    expect(availableSlot).toBeEnabled()
    expect(unavailableSlot).toBeDisabled()
    await user.click(availableSlot)
    await user.click(screen.getByRole('button', { name: 'Review reschedule' }))

    expect(
      await screen.findByRole('heading', {
        name: 'Review appointment reschedule',
      }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Confirm reschedule' }))

    await waitFor(() => expect(mock.history.put).toHaveLength(1))
    expect(mock.history.put[0]?.url).toBe('/admin/appointments/81/reschedule')
    expect(JSON.parse(mock.history.put[0]!.data)).toEqual({
      newDoctorId: 3,
      newDate,
      newStartTime: '09:00',
    })
    expect(
      mock.history.get.some(
        (request) =>
          request.url === '/doctors/3/slots' &&
          request.params?.date === newDate,
      ),
    ).toBe(true)
  })

  it('prevents rescheduling while the doctor is on leave', async () => {
    const user = userEvent.setup()
    const newDate = dateAfter(2)
    mock.onGet('/admin/doctors').reply(200, [doctor])
    mock.onGet('/doctors/3/slots', { params: { date: newDate } }).reply(200, {
      doctorId: 3,
      date: newDate,
      onLeave: true,
      slots: [],
    })

    renderPage(<AdminAppointmentReschedulePage />)

    await user.selectOptions(await screen.findByLabelText('New doctor'), '3')
    fireEvent.change(await screen.findByLabelText('New appointment date'), {
      target: { value: newDate },
    })
    expect(await screen.findByText('Doctor is on leave')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Review reschedule' }),
    ).toBeDisabled()
    expect(mock.history.put).toHaveLength(0)
  })
})

describe('admin route authorization', () => {
  it('allows admins and redirects other roles to their own dashboard', async () => {
    authenticateAs(Role.ADMIN)
    const adminRoute = renderProtectedAdminRoute()
    expect(await screen.findByText('Admin-only content')).toBeInTheDocument()
    adminRoute.unmount()

    authenticateAs(Role.DOCTOR)
    renderProtectedAdminRoute()
    expect(await screen.findByText('Doctor dashboard')).toBeInTheDocument()
  })

  it('redirects unauthenticated users to login', async () => {
    renderProtectedAdminRoute()
    expect(await screen.findByText('Login page')).toBeInTheDocument()
  })
})
