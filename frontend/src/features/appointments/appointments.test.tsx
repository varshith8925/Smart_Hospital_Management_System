import { configureStore } from '@reduxjs/toolkit'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MockAdapter from 'axios-mock-adapter'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { axiosInstance } from '../../api/axiosInstance'
import { authReducer } from '../auth/authSlice'
import { appointmentReducer } from './appointmentSlice'
import { doctorReducer } from '../doctor/doctorSlice'
import { prescriptionReducer } from '../prescriptions/prescriptionSlice'
import { adminReducer } from '../admin/adminSlice'
import { AppointmentDetailsPage } from './pages/AppointmentDetailsPage'
import { AppointmentsPage } from './pages/AppointmentsPage'
import { BookingPage } from './pages/BookingPage'
import { PaymentPage } from './pages/PaymentPage'
import { patientReducer } from '../patient/patientSlice'
import { DoctorDetailsPage } from '../patient/pages/DoctorDetailsPage'
import { AppointmentStatus, PaymentStatus } from '../../types'
import type { Appointment } from '../../types'

const doctor = {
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
}

function dateAfter(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function appointment(
  overrides: Partial<Appointment> = {},
): Appointment {
  return {
    id: 81,
    patientId: 7,
    patientName: 'Patient Name',
    doctorId: doctor.doctorId,
    doctorName: doctor.name,
    departmentName: doctor.departmentName,
    appointmentDate: dateAfter(2),
    startTime: '09:00',
    endTime: '09:30',
    status: AppointmentStatus.PENDING_PAYMENT,
    paymentStatus: PaymentStatus.UNPAID,
    amount: 500,
    reason: 'Follow-up consultation',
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

function renderAppointmentRoutes(initialEntry: string) {
  return render(
    <Provider store={testStore}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route
            element={<DoctorDetailsPage />}
            path="/patient/doctors/:doctorId"
          />
          <Route element={<BookingPage />} path="/patient/booking" />
          <Route
            element={<AppointmentsPage />}
            path="/patient/appointments"
          />
          <Route
            element={<AppointmentDetailsPage />}
            path="/patient/appointments/:appointmentId"
          />
          <Route
            element={<PaymentPage />}
            path="/patient/appointments/:appointmentId/payment"
          />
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
})

afterEach(() => {
  cleanup()
  mock.restore()
})

describe('patient appointments', () => {
  it('books only the API-confirmed slot with the documented request body', async () => {
    const user = userEvent.setup()
    const selectedDate = dateAfter(2)
    const createdAppointment = appointment({ appointmentDate: selectedDate })
    let bookingBody: unknown

    mock.onGet('/doctors').reply(200, [doctor])
    mock.onGet('/doctors/12/slots').reply(200, {
      doctorId: 12,
      date: selectedDate,
      onLeave: false,
      slots: [
        { startTime: '09:00', endTime: '09:30', available: true },
        { startTime: '09:30', endTime: '10:00', available: false },
      ],
    })
    mock.onPost('/appointments').reply((config) => {
      bookingBody = JSON.parse(config.data as string) as unknown
      return [201, createdAppointment]
    })
    mock.onGet('/appointments/my').reply(200, [createdAppointment])

    renderAppointmentRoutes('/patient/doctors/12')
    fireEvent.change(await screen.findByLabelText('Appointment date'), {
      target: { value: selectedDate },
    })
    await user.click(
      await screen.findByRole('button', { name: /09:00.*Available/i }),
    )
    await user.click(
      screen.getByRole('button', { name: /Continue to booking/i }),
    )

    await user.type(
      await screen.findByLabelText('Reason for appointment'),
      'Follow-up consultation',
    )
    await user.click(
      screen.getByRole('button', { name: /Confirm and continue to payment/i }),
    )

    expect(await screen.findByText('Choose payment method')).toBeInTheDocument()
    expect(bookingBody).toEqual({
      doctorId: 12,
      appointmentDate: selectedDate,
      startTime: '09:00',
      reason: 'Follow-up consultation',
    })
    expect(mock.history.post.filter((request) => request.url === '/appointments'))
      .toHaveLength(1)
  })

  it('returns to availability when the selected slot conflicts at booking time', async () => {
    const user = userEvent.setup()
    const selectedDate = dateAfter(2)
    let slotRequests = 0

    mock.onGet('/doctors').reply(200, [doctor])
    mock.onGet('/doctors/12/slots').reply(() => {
      slotRequests += 1
      return [
        200,
        {
          doctorId: 12,
          date: selectedDate,
          onLeave: false,
          slots: [{ startTime: '09:00', endTime: '09:30', available: true }],
        },
      ]
    })
    mock.onPost('/appointments').reply(409, {
      timestamp: '2026-12-27T12:00:00',
      status: 409,
      error: 'Conflict',
      message: 'This appointment slot is no longer available.',
      fieldErrors: null,
    })

    renderAppointmentRoutes('/patient/doctors/12')
    fireEvent.change(await screen.findByLabelText('Appointment date'), {
      target: { value: selectedDate },
    })
    await user.click(
      await screen.findByRole('button', { name: /09:00.*Available/i }),
    )
    await user.click(
      screen.getByRole('button', { name: /Continue to booking/i }),
    )
    await user.type(
      await screen.findByLabelText('Reason for appointment'),
      'Follow-up consultation',
    )
    await user.click(
      screen.getByRole('button', { name: /Confirm and continue to payment/i }),
    )

    expect(
      await screen.findByLabelText('Appointment date'),
    ).toHaveValue(selectedDate)
    await waitFor(() => expect(slotRequests).toBe(2))
  })

  it('submits the selected simulated payment method and shows only a confirmed response', async () => {
    const user = userEvent.setup()
    const currentAppointment = appointment()
    const paymentResponse = {
      appointmentId: currentAppointment.id,
      status: AppointmentStatus.CONFIRMED,
      paymentStatus: PaymentStatus.PAID,
      transactionRef: 'TXN-81',
      amountPaid: 500,
    }
    let paymentBody: unknown

    mock.onGet('/appointments/my').reply(200, [currentAppointment])
    mock.onPost('/appointments/81/pay').reply((config) => {
      paymentBody = JSON.parse(config.data as string) as unknown
      return [200, paymentResponse]
    })

    renderAppointmentRoutes('/patient/appointments/81/payment')
    await screen.findByText('Choose payment method')
    await user.click(screen.getByRole('radio', { name: 'Cash' }))
    await user.click(
      screen.getByRole('button', { name: /Confirm simulated payment/i }),
    )

    expect(await screen.findByText('Payment confirmed')).toBeInTheDocument()
    expect(screen.getByText('TXN-81')).toBeInTheDocument()
    expect(paymentBody).toEqual({ paymentMethod: 'CASH' })
  })

  it('loads a direct appointment URL from the list and cancels without a request body', async () => {
    const user = userEvent.setup()
    const currentAppointment = appointment()
    const cancelledAppointment = appointment({
      status: AppointmentStatus.CANCELLED,
    })
    let cancellationBody: string | undefined
    let listRequests = 0

    mock.onGet('/appointments/my').reply(() => {
      listRequests += 1
      return [200, listRequests === 1 ? [currentAppointment] : [cancelledAppointment]]
    })
    mock.onPatch('/appointments/81/cancel').reply((config) => {
      cancellationBody = config.data as string | undefined
      return [204]
    })

    renderAppointmentRoutes('/patient/appointments/81')
    expect(await screen.findByText('Follow-up consultation')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cancel appointment' }))
    await user.click(
      screen.getByRole('button', { name: 'Confirm cancellation' }),
    )

    await waitFor(() => expect(listRequests).toBe(2))
    expect(cancellationBody).toBeUndefined()
    expect(await screen.findByText('Cancelled')).toBeInTheDocument()
    expect(mock.history.get.every((request) => request.url === '/appointments/my'))
      .toBe(true)
  })

  it('applies status filters through the documented appointment list query', async () => {
    const user = userEvent.setup()
    mock.onGet('/appointments/my').reply(200, [])

    renderAppointmentRoutes('/patient/appointments')
    await screen.findByText('No appointments yet')
    await user.selectOptions(
      screen.getByLabelText('Appointment status'),
      'COMPLETED',
    )

    await waitFor(() =>
      expect(mock.history.get.some((request) => request.params?.status === 'COMPLETED'))
        .toBe(true),
    )
  })
})
