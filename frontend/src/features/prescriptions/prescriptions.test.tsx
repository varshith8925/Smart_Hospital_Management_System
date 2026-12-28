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
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axiosInstance, setAuthSessionCallbacks } from '../../api/axiosInstance'
import { authSessionExpired, loginUser } from '../auth/authSlice'
import { RoleBasedRoute } from '../auth/routes/RoleBasedRoute'
import { appointmentReducer } from '../appointments/appointmentSlice'
import { doctorReducer } from '../doctor/doctorSlice'
import { adminReducer } from '../admin/adminSlice'
import {
  createDoctorPrescription,
  fetchPatientPrescriptions,
  prescriptionReducer,
  selectPatientPrescriptionList,
} from './prescriptionSlice'
import { DoctorPrescriptionFormPage } from './pages/DoctorPrescriptionFormPage'
import { DoctorPrescriptionsPage } from './pages/DoctorPrescriptionsPage'
import { PatientPrescriptionDetailsPage } from './pages/PatientPrescriptionDetailsPage'
import { PatientPrescriptionsPage } from './pages/PatientPrescriptionsPage'
import { patientReducer } from '../patient/patientSlice'
import { authReducer } from '../auth/authSlice'
import { storeTokens } from '../auth/tokenStorage'
import { Role, AppointmentStatus, PaymentStatus } from '../../types'
import type {
  Appointment,
  Role as RoleType,
} from '../../types'
import type { PatientPrescription } from './types/prescriptionTypes'

const appointment: Appointment = {
  id: 101,
  patientId: 10,
  patientName: 'Rahul Sharma',
  doctorId: 3,
  doctorName: 'Dr. Ananya Rao',
  departmentName: 'Cardiology',
  appointmentDate: '2026-12-30',
  startTime: '09:00',
  endTime: '09:30',
  status: AppointmentStatus.CONFIRMED,
  paymentStatus: PaymentStatus.PAID,
  amount: 500,
  reason: 'Routine checkup',
}

const prescriptions: PatientPrescription[] = [
  {
    prescriptionId: 55,
    appointmentId: 101,
    appointmentDate: '2026-12-30',
    doctorName: 'Dr. Ananya Rao',
    diagnosis: 'Viral Fever',
    notes: 'Rest and drink plenty of fluids.',
    items: [
      {
        medicineName: 'Paracetamol',
        dosage: '500mg',
        frequency: '1-0-1',
        durationDays: 3,
      },
      {
        medicineName: 'Cetirizine',
        dosage: '10mg',
        frequency: '0-0-1',
        durationDays: 5,
      },
    ],
  },
  {
    prescriptionId: 56,
    appointmentId: 102,
    appointmentDate: '2026-12-18',
    doctorName: 'Dr. Sam Lee',
    diagnosis: 'Seasonal Allergy',
    notes: '',
    items: [],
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

function authenticateAs(role: RoleType) {
  const user = {
    id: role === Role.PATIENT ? 10 : 3,
    name: role === Role.PATIENT ? 'Rahul Sharma' : 'Dr. Ananya Rao',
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
  storeTokens(
    { accessToken: 'test-access', refreshToken: 'test-refresh' },
    false,
  )
}

function LocationView() {
  const location = useLocation()
  return <p>Location: {location.pathname}</p>
}

function renderPortal(initialEntry: string) {
  return render(
    <Provider store={testStore}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route element={<RoleBasedRoute allowedRoles={[Role.PATIENT]} />}>
            <Route path="/patient">
              <Route
                element={<PatientPrescriptionsPage />}
                path="prescriptions"
              />
              <Route
                element={<PatientPrescriptionDetailsPage />}
                path="prescriptions/:prescriptionId"
              />
            </Route>
          </Route>
          <Route element={<RoleBasedRoute allowedRoles={[Role.DOCTOR]} />}>
            <Route path="/doctor">
              <Route
                element={<DoctorPrescriptionsPage />}
                path="prescriptions"
              />
              <Route
                element={<DoctorPrescriptionFormPage />}
                path="prescriptions/new"
              />
            </Route>
          </Route>
          <Route element={<LocationView />} path="*" />
        </Routes>
      </MemoryRouter>
    </Provider>,
  )
}

beforeEach(() => {
  mock = new MockAdapter(axiosInstance)
  localStorage.clear()
  sessionStorage.clear()
  testStore = createStore()
  setAuthSessionCallbacks({
    onTokensRotated: () => undefined,
    onSessionExpired: () => testStore.dispatch(authSessionExpired()),
  })
})

afterEach(() => {
  cleanup()
  mock.restore()
  vi.restoreAllMocks()
  localStorage.clear()
  sessionStorage.clear()
  setAuthSessionCallbacks({})
})

describe('patient prescription viewing', () => {
  it('loads, searches, date-filters, and opens details from the same response', async () => {
    const user = userEvent.setup()
    authenticateAs(Role.PATIENT)
    mock.onGet('/patient/prescriptions').reply(200, prescriptions)
    renderPortal('/patient/prescriptions')

    expect(await screen.findByText('Viral Fever')).toBeVisible()
    expect(screen.getByText('2 medicines')).toBeVisible()
    expect(mock.history.get).toHaveLength(1)

    await user.type(
      screen.getByLabelText('Search prescriptions'),
      'ananya',
    )
    expect(screen.getByText('Viral Fever')).toBeVisible()
    expect(screen.queryByText('Seasonal Allergy')).not.toBeInTheDocument()

    await user.clear(screen.getByLabelText('Search prescriptions'))
    fireEvent.change(screen.getByLabelText('Filter by appointment date'), {
      target: { value: '2026-12-18' },
    })
    expect(screen.getByText('Seasonal Allergy')).toBeVisible()
    expect(screen.queryByText('Viral Fever')).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Filter by appointment date'), {
      target: { value: '' },
    })
    await user.click(
      await screen.findAllByRole('link', { name: 'View details' }).then(
        (links) => links[0]!,
      ),
    )

    expect(await screen.findByText(/Prescription #55/)).toBeVisible()
    expect(screen.getByText('Appointment ID')).toBeVisible()
    expect(screen.getByText('101')).toBeVisible()
    expect(screen.getByText('Paracetamol')).toBeVisible()
    expect(screen.getByText('Rest and drink plenty of fluids.')).toBeVisible()
    expect(mock.history.get).toHaveLength(1)
  })

  it('loads a direct details URL using only the documented patient list endpoint', async () => {
    authenticateAs(Role.PATIENT)
    mock.onGet('/patient/prescriptions').reply(200, prescriptions)
    renderPortal('/patient/prescriptions/55')

    expect(await screen.findByText(/Prescription #55/)).toBeVisible()
    expect(mock.history.get.map((request) => request.url)).toEqual([
      '/patient/prescriptions',
    ])
  })

  it('shows an empty state and retries a failed list request', async () => {
    const user = userEvent.setup()
    authenticateAs(Role.PATIENT)
    mock.onGet('/patient/prescriptions').replyOnce(500, {
      timestamp: '2026-12-27T12:55:00',
      status: 500,
      error: 'Internal Server Error',
      message: 'Prescription service unavailable.',
      fieldErrors: null,
    })
    mock.onGet('/patient/prescriptions').reply(200, [])
    renderPortal('/patient/prescriptions')

    expect(
      await screen.findByText('Prescriptions could not be loaded'),
    ).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(
      await screen.findByText('No prescriptions available yet.'),
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'View appointments' })).toHaveAttribute(
      'href',
      '/patient/appointments',
    )
  })
})

describe('doctor prescription creation', () => {
  it('validates, manages multiple medicines, reviews, and submits the exact request', async () => {
    const user = userEvent.setup()
    authenticateAs(Role.DOCTOR)
    mock.onGet('/doctor/appointments').reply(200, [appointment])
    mock.onPost('/doctor/prescriptions').reply(201, null)
    renderPortal('/doctor/prescriptions/new?appointmentId=101')

    await screen.findByRole('option', {
      name: /#101 · Rahul Sharma/,
    })
    await user.click(
      screen.getByRole('button', { name: 'Review prescription' }),
    )
    expect(await screen.findByText('Enter a diagnosis.')).toBeVisible()
    expect(screen.getByText('Add at least one medicine.')).toBeVisible()

    await user.type(
      screen.getByLabelText('Diagnosis'),
      'Viral Fever',
    )
    await user.type(
      screen.getByLabelText('Doctor notes'),
      'Rest and drink plenty of fluids.',
    )
    await user.click(screen.getByRole('button', { name: 'Add medicine' }))
    await user.click(screen.getByRole('button', { name: 'Add medicine' }))

    await user.type(screen.getAllByLabelText('Medicine name')[0]!, 'Paracetamol')
    await user.type(screen.getAllByLabelText('Dosage')[0]!, '500mg')
    await user.type(screen.getAllByLabelText('Frequency')[0]!, '1-0-1')
    await user.type(screen.getAllByLabelText('Duration (days)')[0]!, '3')

    await user.type(screen.getAllByLabelText('Medicine name')[1]!, 'Temporary')
    await user.click(
      screen.getByRole('button', { name: 'Remove medicine 2' }),
    )
    expect(screen.getAllByLabelText('Medicine name')).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Add medicine' }))
    await user.type(screen.getAllByLabelText('Medicine name')[1]!, 'Cetirizine')
    await user.type(screen.getAllByLabelText('Dosage')[1]!, '10mg')
    await user.type(screen.getAllByLabelText('Frequency')[1]!, '0-0-1')
    await user.type(screen.getAllByLabelText('Duration (days)')[1]!, '5')
    await user.click(
      screen.getByRole('button', { name: 'Review prescription' }),
    )

    const review = await screen.findByRole('dialog')
    expect(review).toHaveTextContent('Patient')
    expect(review).toHaveTextContent('Paracetamol')
    expect(review).toHaveTextContent('Cetirizine')
    await user.click(
      screen.getByRole('button', { name: 'Confirm and submit' }),
    )

    await screen.findByText('Appointments returned by the hospital')
    expect(JSON.parse(mock.history.post[0]!.data as string)).toEqual({
      appointmentId: 101,
      diagnosis: 'Viral Fever',
      notes: 'Rest and drink plenty of fluids.',
      items: [
        {
          medicineName: 'Paracetamol',
          dosage: '500mg',
          frequency: '1-0-1',
          durationDays: 3,
        },
        {
          medicineName: 'Cetirizine',
          dosage: '10mg',
          frequency: '0-0-1',
          durationDays: 5,
        },
      ],
    })
    expect(mock.history.post).toHaveLength(1)
  })

  it('maps backend field validation errors to the medicine form', async () => {
    const user = userEvent.setup()
    authenticateAs(Role.DOCTOR)
    mock.onGet('/doctor/appointments').reply(200, [appointment])
    mock.onPost('/doctor/prescriptions').reply(400, {
      timestamp: '2026-12-27T12:55:00',
      status: 400,
      error: 'Validation Failed',
      message: 'One or more fields are invalid.',
      fieldErrors: {
        'items[0].durationDays': 'Duration must be positive.',
      },
    })
    renderPortal('/doctor/prescriptions/new')

    await screen.findByRole('option', {
      name: /#101 · Rahul Sharma/,
    })
    await user.selectOptions(
      screen.getByLabelText('Select appointment'),
      '101',
    )
    await user.type(screen.getByLabelText('Diagnosis'), 'Viral Fever')
    await user.click(screen.getByRole('button', { name: 'Add medicine' }))
    await user.type(screen.getByLabelText('Medicine name'), 'Paracetamol')
    await user.type(screen.getByLabelText('Dosage'), '500mg')
    await user.type(screen.getByLabelText('Frequency'), '1-0-1')
    await user.type(screen.getByLabelText('Duration (days)'), '3')
    await user.click(
      screen.getByRole('button', { name: 'Review prescription' }),
    )
    await user.click(
      await screen.findByRole('button', { name: 'Confirm and submit' }),
    )

    expect(
      await screen.findByText('Duration must be positive.'),
    ).toBeVisible()
    expect(mock.history.post).toHaveLength(1)
  })

  it('prevents concurrent duplicate prescription requests', async () => {
    let resolvePost: (() => void) | undefined
    mock.onPost('/doctor/prescriptions').reply(
      () =>
        new Promise((resolve) => {
          resolvePost = () => resolve([201, null])
        }),
    )
    const request = {
      appointmentId: 101,
      diagnosis: 'Viral Fever',
      notes: '',
      items: [
        {
          medicineName: 'Paracetamol',
          dosage: '500mg',
          frequency: '1-0-1',
          durationDays: 3,
        },
      ],
    }

    const first = testStore.dispatch(createDoctorPrescription(request))
    await waitFor(() =>
      expect(testStore.getState().prescriptions.submission.status).toBe(
        'loading',
      ),
    )
    const second = await testStore.dispatch(createDoctorPrescription(request))
    expect(second.meta.requestStatus).toBe('rejected')
    if (second.meta.requestStatus === 'rejected') {
      expect(second.meta.condition).toBe(true)
    }
    resolvePost?.()
    await first.unwrap()
    expect(mock.history.post).toHaveLength(1)
  })

  it('does not retain patient prescription data after session expiry', async () => {
    mock.onGet('/patient/prescriptions').reply(200, prescriptions)
    await testStore.dispatch(fetchPatientPrescriptions(undefined)).unwrap()
    expect(
      selectPatientPrescriptionList(testStore.getState()).items,
    ).toHaveLength(2)

    testStore.dispatch(authSessionExpired())
    expect(
      selectPatientPrescriptionList(testStore.getState()).items,
    ).toEqual([])
  })

  it('redirects patients away from the doctor prescription workflow', async () => {
    authenticateAs(Role.PATIENT)
    renderPortal('/doctor/prescriptions/new')
    expect(await screen.findByText('Location: /patient/dashboard')).toBeVisible()
    expect(mock.history.get).toHaveLength(0)
    expect(mock.history.post).toHaveLength(0)
  })
})
