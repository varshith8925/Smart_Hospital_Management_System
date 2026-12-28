import { configureStore } from '@reduxjs/toolkit'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MockAdapter from 'axios-mock-adapter'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { axiosInstance } from '../../api/axiosInstance'
import { authReducer, loginUser } from '../auth/authSlice'
import { appointmentReducer } from '../appointments/appointmentSlice'
import { patientReducer } from '../patient/patientSlice'
import {
  doctorReducer,
  updateDoctorAppointmentStatus,
} from './doctorSlice'
import { prescriptionReducer } from '../prescriptions/prescriptionSlice'
import { adminReducer } from '../admin/adminSlice'
import { AppointmentStatus, DayOfWeek, LeaveStatus, PaymentStatus, Role } from '../../types'
import type { Appointment } from '../../types'
import { getLocalDateString } from '../../utils/localDate'
import { RoleBasedRoute } from '../auth/routes/RoleBasedRoute'
import { DoctorDashboard } from './pages/DoctorDashboard'
import { DoctorAppointmentsPage } from './pages/DoctorAppointmentsPage'
import { WorkingHoursPage } from './pages/WorkingHoursPage'
import { DoctorLeavesPage } from './pages/DoctorLeavesPage'
import { PatientHistoryPage } from './pages/PatientHistoryPage'

function daysFromToday(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function appointment(overrides: Partial<Appointment> = {}): Appointment {
  return {
    id: 51,
    patientId: 10,
    patientName: 'Rahul Sharma',
    doctorId: 3,
    doctorName: 'Dr. Ananya Rao',
    departmentName: 'Cardiology',
    appointmentDate: getLocalDateString(),
    startTime: '09:00',
    endTime: '09:30',
    status: AppointmentStatus.CONFIRMED,
    paymentStatus: PaymentStatus.PAID,
    amount: 500,
    reason: 'Routine checkup',
    ...overrides,
  }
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

function renderPage(
  element: React.ReactNode,
  initialEntry: string,
  routePattern = initialEntry,
) {
  return render(
    <Provider store={testStore}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route element={element} path={routePattern} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  )
}

function authenticateAsDoctor() {
  testStore.dispatch(
    loginUser.fulfilled(
      {
        accessToken: 'test-access',
        refreshToken: 'test-refresh',
        tokenType: 'Bearer',
        expiresIn: 900,
        user: {
          id: 3,
          name: 'Dr. Ananya Rao',
          email: 'doctor@example.test',
          role: Role.DOCTOR,
        },
      },
      'test-login',
      {
        email: 'doctor@example.test',
        password: 'not-used',
        rememberMe: false,
      },
    ),
  )
}

beforeEach(() => {
  mock = new MockAdapter(axiosInstance)
  localStorage.clear()
  sessionStorage.clear()
  testStore = createStore()
})

afterEach(() => {
  cleanup()
  mock.restore()
})

describe('Doctor portal', () => {
  it('loads a data-backed dashboard using the signed-in doctor and documented APIs', async () => {
    authenticateAsDoctor()
    const records = [
      appointment(),
      appointment({
        id: 52,
        appointmentDate: daysFromToday(-2),
        startTime: '11:00',
        status: AppointmentStatus.COMPLETED,
      }),
    ]
    mock.onGet('/doctor/appointments').reply(200, records)
    mock.onGet('/doctor/working-hours').reply(200, [
      {
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00',
        endTime: '13:00',
        active: true,
      },
      {
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '14:00',
        endTime: '17:00',
        active: true,
      },
    ])
    mock.onGet('/doctor/leaves').reply(200, [
      {
        id: 14,
        doctorId: 3,
        doctorName: 'Dr. Ananya Rao',
        startDate: daysFromToday(5),
        endDate: daysFromToday(6),
        reason: 'Family function',
        status: LeaveStatus.PENDING,
        adminComment: null,
      },
    ])

    renderPage(<DoctorDashboard />, '/doctor/dashboard')

    expect(
      await screen.findByRole('heading', { name: 'Welcome, Dr. Ananya Rao' }),
    ).toBeInTheDocument()
    expect((await screen.findAllByText('Rahul Sharma')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('2').length).toBeGreaterThan(0)
    expect(await screen.findByText('Pending')).toBeInTheDocument()
    expect(mock.history.get.map((request) => request.url)).toEqual(
      expect.arrayContaining([
        '/doctor/appointments',
        '/doctor/working-hours',
        '/doctor/leaves',
      ]),
    )
  })

  it('filters appointments by status and submits the exact status update request', async () => {
    const user = userEvent.setup()
    let currentAppointment = appointment()
    let updateBody: unknown
    mock.onGet('/doctor/appointments').reply(() => [200, [currentAppointment]])
    mock.onPut('/doctor/appointments/51/status').reply((config) => {
      updateBody = JSON.parse(config.data as string) as unknown
      currentAppointment = {
        ...currentAppointment,
        status: AppointmentStatus.COMPLETED,
      }
      return [200]
    })

    renderPage(<DoctorAppointmentsPage />, '/doctor/appointments')

    expect((await screen.findAllByText('Rahul Sharma')).length).toBeGreaterThan(0)
    expect(
      screen.getAllByRole('link', { name: 'Rahul Sharma' })[0],
    ).toHaveAttribute('href', '/doctor/patients/10/history')
    await user.selectOptions(
      screen.getByLabelText('Filter by status'),
      AppointmentStatus.CONFIRMED,
    )
    await user.selectOptions(
      screen.getByLabelText('Filter by status'),
      '',
    )
    await user.selectOptions(
      screen.getAllByLabelText('Update status')[0],
      AppointmentStatus.COMPLETED,
    )
    await user.click(
      screen.getByRole('button', { name: 'Confirm status update' }),
    )

    expect(
      (await screen.findAllByText('Completed', { selector: 'span' })).length,
    ).toBeGreaterThan(0)
    expect(updateBody).toEqual({ status: 'COMPLETED' })
    expect(mock.history.put).toHaveLength(1)
    expect(
      mock.history.get.some(
        (request) => request.params?.date === getLocalDateString(),
      ),
    ).toBe(true)
  })

  it('shows backend appointment-status errors without claiming success', async () => {
    const user = userEvent.setup()
    mock.onGet('/doctor/appointments').reply(200, [appointment()])
    mock.onPut('/doctor/appointments/51/status').reply(409, {
      timestamp: '2026-12-27T12:55:00',
      status: 409,
      error: 'Conflict',
      message: 'This status update is not allowed.',
      fieldErrors: null,
    })

    renderPage(<DoctorAppointmentsPage />, '/doctor/appointments')
    await screen.findAllByText('Rahul Sharma')
    await user.selectOptions(
      screen.getAllByLabelText('Update status')[0],
      AppointmentStatus.COMPLETED,
    )
    await user.click(
      screen.getByRole('button', { name: 'Confirm status update' }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This status update is not allowed.',
    )
    expect(mock.history.put).toHaveLength(1)
  })

  it('fetches appointment records again when a past date is selected', async () => {
    mock.onGet('/doctor/appointments').reply(200, [])
    renderPage(<DoctorAppointmentsPage />, '/doctor/appointments')
    await screen.findByText('No appointments for this date')

    const pastDate = daysFromToday(-5)
    fireEvent.change(screen.getByLabelText('Appointment date'), {
      target: { value: pastDate },
    })

    await waitFor(() =>
      expect(
        mock.history.get.some(
          (request) => request.params?.date === pastDate,
        ),
      ).toBe(true),
    )
  })

  it('prevents duplicate status-update requests while the first request is pending', async () => {
    let completeRequest: (() => void) | undefined
    mock.onPut('/doctor/appointments/51/status').reply(
      () =>
        new Promise((resolve) => {
          completeRequest = () => resolve([200])
        }),
    )
    const request = {
      appointmentId: 51,
      status: AppointmentStatus.COMPLETED,
    }
    const first = testStore.dispatch(updateDoctorAppointmentStatus(request))
    await waitFor(() =>
      expect(testStore.getState().doctor.updatingAppointmentIds).toContain(51),
    )
    const second = await testStore.dispatch(
      updateDoctorAppointmentStatus(request),
    )
    expect(second.meta.requestStatus).toBe('rejected')
    if (second.meta.requestStatus === 'rejected') {
      expect(second.meta.condition).toBe(true)
    }
    completeRequest?.()
    await first.unwrap()
    expect(mock.history.put).toHaveLength(1)
  })

  it('validates overlaps and replaces the complete working-hours schedule', async () => {
    const user = userEvent.setup()
    const initialSchedule = [
      {
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00',
        endTime: '13:00',
        active: true,
      },
      {
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '14:00',
        endTime: '17:00',
        active: true,
      },
      {
        dayOfWeek: DayOfWeek.TUESDAY,
        startTime: '09:00',
        endTime: '13:00',
        active: true,
      },
    ]
    let updateBody: unknown
    mock.onGet('/doctor/working-hours').reply(200, initialSchedule)
    mock.onPut('/doctor/working-hours').reply((config) => {
      updateBody = JSON.parse(config.data as string) as unknown
      return [200]
    })

    renderPage(<WorkingHoursPage />, '/doctor/working-hours')
    await screen.findByLabelText('Monday interval 2 end')
    await user.click(screen.getAllByRole('button', { name: 'Add interval' })[0])
    fireEvent.change(screen.getByLabelText('Monday interval 3 start'), {
      target: { value: '11:00' },
    })
    fireEvent.change(screen.getByLabelText('Monday interval 3 end'), {
      target: { value: '12:00' },
    })
    await user.click(screen.getByRole('checkbox', { name: 'Active Tuesday' }))
    await user.click(
      screen.getByRole('button', { name: 'Save complete schedule' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('overlap')
    expect(mock.history.put).toHaveLength(0)

    fireEvent.change(screen.getByLabelText('Monday interval 3 start'), {
      target: { value: '17:00' },
    })
    fireEvent.change(screen.getByLabelText('Monday interval 3 end'), {
      target: { value: '18:00' },
    })
    await user.click(
      screen.getByRole('button', { name: 'Save complete schedule' }),
    )

    await waitFor(() => expect(mock.history.put).toHaveLength(1))
    expect(updateBody).toEqual([
      ...initialSchedule.slice(0, 2),
      { ...initialSchedule[2], active: false },
      {
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '17:00',
        endTime: '18:00',
        active: true,
      },
    ])
    expect(mock.history.get.filter((request) => request.url === '/doctor/working-hours'))
      .toHaveLength(2)
  })

  it('validates leave dates and submits the documented request body', async () => {
    const user = userEvent.setup()
    const savedRequest = {
      id: 14,
      doctorId: 3,
      doctorName: 'Dr. Ananya Rao',
      startDate: daysFromToday(5),
      endDate: daysFromToday(6),
      reason: 'Family function',
      status: LeaveStatus.PENDING,
      adminComment: null,
    }
    let leaveRequests: typeof savedRequest[] = []
    let requestBody: unknown
    mock.onGet('/doctor/leaves').reply(() => [200, leaveRequests])
    mock.onPost('/doctor/leaves').reply((config) => {
      requestBody = JSON.parse(config.data as string) as unknown
      leaveRequests = [savedRequest]
      return [201, savedRequest]
    })

    renderPage(<DoctorLeavesPage />, '/doctor/leaves')
    await screen.findByText('No leave requests yet')
    fireEvent.change(screen.getByLabelText('Start date'), {
      target: { value: daysFromToday(5) },
    })
    fireEvent.change(screen.getByLabelText('End date'), {
      target: { value: daysFromToday(4) },
    })
    await user.type(screen.getByLabelText('Reason'), 'Family function')
    await user.click(screen.getByRole('button', { name: 'Submit leave request' }))

    expect(
      await screen.findByText('End date cannot be before start date.'),
    ).toBeInTheDocument()
    expect(mock.history.post).toHaveLength(0)

    fireEvent.change(screen.getByLabelText('End date'), {
      target: { value: daysFromToday(6) },
    })
    await user.click(screen.getByRole('button', { name: 'Submit leave request' }))
    expect(    await screen.findByText('Request #14')).toBeInTheDocument()
    expect(screen.getAllByText('Pending').length).toBeGreaterThan(0)
    expect(requestBody).toEqual({
      startDate: daysFromToday(5),
      endDate: daysFromToday(6),
      reason: 'Family function',
    })
    expect(mock.history.post).toHaveLength(1)
  })

  it('renders patient medical history from the documented response fields', async () => {
    mock.onGet('/doctor/patients/10/history').reply(200, {
      patientId: 10,
      patientName: 'Rahul Sharma',
      age: 24,
      bloodGroup: 'O+',
      pastPrescriptions: [
        {
          prescriptionId: 55,
          appointmentDate: '2026-11-12',
          doctorName: 'Dr. Ananya Rao',
          diagnosis: 'Mild Hypertension',
          notes: 'Reduce salt intake.',
          items: [
            {
              medicineName: 'Amlodipine',
              dosage: '5mg',
              frequency: '1-0-0',
              durationDays: 30,
            },
          ],
        },
      ],
    })

    renderPage(
      <PatientHistoryPage />,
      '/doctor/patients/10/history',
      '/doctor/patients/:patientId/history',
    )
    expect(await screen.findByText('Rahul Sharma')).toBeInTheDocument()
    expect(screen.getByText('Mild Hypertension')).toBeInTheDocument()
    expect(screen.getByText('Amlodipine')).toBeInTheDocument()
    expect(mock.history.get[0].url).toBe('/doctor/patients/10/history')
  })

  it('shows the patient information when no prescription history is returned', async () => {
    mock.onGet('/doctor/patients/10/history').reply(200, {
      patientId: 10,
      patientName: 'Rahul Sharma',
      age: 24,
      bloodGroup: 'O+',
      pastPrescriptions: [],
    })

    renderPage(
      <PatientHistoryPage />,
      '/doctor/patients/10/history',
      '/doctor/patients/:patientId/history',
    )

    expect(await screen.findByText('Rahul Sharma')).toBeInTheDocument()
    expect(screen.getByText('No prescription history')).toBeInTheDocument()
  })

  it('redirects a patient away from doctor-only medical history', async () => {
    testStore.dispatch(
      loginUser.fulfilled(
        {
          accessToken: 'patient-access',
          refreshToken: 'patient-refresh',
          tokenType: 'Bearer',
          expiresIn: 900,
          user: {
            id: 10,
            name: 'Patient Account',
            email: 'patient@example.test',
            role: Role.PATIENT,
          },
        },
        'patient-login',
        {
          email: 'patient@example.test',
          password: 'not-used',
          rememberMe: false,
        },
      ),
    )

    render(
      <Provider store={testStore}>
        <MemoryRouter initialEntries={['/doctor/patients/10/history']}>
          <Routes>
            <Route element={<RoleBasedRoute allowedRoles={[Role.DOCTOR]} />} path="/doctor">
              <Route
                element={<p>Confidential patient history</p>}
                path="patients/:patientId/history"
              />
            </Route>
            <Route element={<p>Patient dashboard</p>} path="/patient/dashboard" />
          </Routes>
        </MemoryRouter>
      </Provider>,
    )

    expect(await screen.findByText('Patient dashboard')).toBeInTheDocument()
    expect(screen.queryByText('Confidential patient history')).toBeNull()
  })
})
