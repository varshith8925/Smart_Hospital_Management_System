import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { ApiClientError } from '../../api/axiosInstance'
import type { RootState } from '../../app/store'
import { AppointmentStatus } from '../../types'
import { appointmentApi } from './api/appointmentApi'
import type {
  Appointment,
  AppointmentApiError,
  BookAppointmentRequest,
} from './types/appointmentTypes'
import type { PaymentMethod, PaymentResponse } from './types/paymentTypes'

type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

interface AppointmentState {
  appointments: Appointment[]
  selectedAppointment: Appointment | null
  listStatus: RequestStatus
  listError: AppointmentApiError | null
  statusFilter: AppointmentStatus | null
  listRequestId: string | null
  isBooking: boolean
  bookingError: AppointmentApiError | null
  isPaying: boolean
  paymentError: AppointmentApiError | null
  paymentResult: PaymentResponse | null
  cancelingAppointmentId: number | null
  cancellationError: AppointmentApiError | null
}

const initialState: AppointmentState = {
  appointments: [],
  selectedAppointment: null,
  listStatus: 'idle',
  listError: null,
  statusFilter: null,
  listRequestId: null,
  isBooking: false,
  bookingError: null,
  isPaying: false,
  paymentError: null,
  paymentResult: null,
  cancelingAppointmentId: null,
  cancellationError: null,
}

function getApiError(error: unknown): AppointmentApiError {
  if (error instanceof ApiClientError) {
    return {
      message: error.data?.message ?? error.message,
      status: error.status,
      fieldErrors: error.data?.fieldErrors,
    }
  }
  if (error instanceof Error) return { message: error.message }
  return { message: 'The request could not be completed. Please try again.' }
}

export const fetchMyAppointments = createAsyncThunk<
  Appointment[],
  AppointmentStatus | undefined,
  { state: RootState; rejectValue: AppointmentApiError }
>(
  'appointments/fetchMyAppointments',
  async (status, { rejectWithValue }) => {
    try {
      return await appointmentApi.getMyAppointments(status)
    } catch (error) {
      return rejectWithValue(getApiError(error))
    }
  },
  {
    condition: (status, { getState }) => {
      const current = getState().appointments
      return !(
        current.listStatus === 'loading' &&
        current.statusFilter === (status ?? null)
      )
    },
  },
)

export const bookAppointment = createAsyncThunk<
  Appointment,
  BookAppointmentRequest,
  { state: RootState; rejectValue: AppointmentApiError }
>(
  'appointments/bookAppointment',
  async (request, { rejectWithValue }) => {
    try {
      return await appointmentApi.bookAppointment(request)
    } catch (error) {
      return rejectWithValue(getApiError(error))
    }
  },
  {
    condition: (_, { getState }) => !getState().appointments.isBooking,
  },
)

export const payForAppointment = createAsyncThunk<
  PaymentResponse,
  { appointmentId: number; paymentMethod: PaymentMethod },
  { state: RootState; rejectValue: AppointmentApiError }
>(
  'appointments/payForAppointment',
  async ({ appointmentId, paymentMethod }, { rejectWithValue }) => {
    try {
      return await appointmentApi.payAppointment(appointmentId, paymentMethod)
    } catch (error) {
      return rejectWithValue(getApiError(error))
    }
  },
  {
    condition: (_, { getState }) => !getState().appointments.isPaying,
  },
)

export const cancelAppointment = createAsyncThunk<
  number,
  number,
  { state: RootState; rejectValue: AppointmentApiError }
>(
  'appointments/cancelAppointment',
  async (appointmentId, { rejectWithValue }) => {
    try {
      await appointmentApi.cancelAppointment(appointmentId)
      return appointmentId
    } catch (error) {
      return rejectWithValue(getApiError(error))
    }
  },
  {
    condition: (_, { getState }) =>
      getState().appointments.cancelingAppointmentId === null,
  },
)

function replaceAppointment(
  appointments: Appointment[],
  updatedAppointment: Appointment,
): void {
  const index = appointments.findIndex(
    (appointment) => appointment.id === updatedAppointment.id,
  )
  if (index === -1) {
    appointments.unshift(updatedAppointment)
  } else {
    appointments[index] = updatedAppointment
  }
}

const appointmentSlice = createSlice({
  name: 'appointments',
  initialState,
  reducers: {
    setAppointmentStatusFilter(
      state,
      action: PayloadAction<AppointmentStatus | null>,
    ) {
      state.statusFilter = action.payload
    },
    clearBookingError(state) {
      state.bookingError = null
    },
    clearPaymentError(state) {
      state.paymentError = null
    },
    clearCancellationError(state) {
      state.cancellationError = null
    },
    setSelectedAppointment(
      state,
      action: PayloadAction<Appointment | null>,
    ) {
      state.selectedAppointment = action.payload
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyAppointments.pending, (state, action) => {
        state.listStatus = 'loading'
        state.listError = null
        state.listRequestId = action.meta.requestId
        state.statusFilter = action.meta.arg ?? null
      })
      .addCase(fetchMyAppointments.fulfilled, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return
        state.listStatus = 'succeeded'
        state.appointments = action.payload
        state.listError = null
        if (state.selectedAppointment) {
          state.selectedAppointment =
            action.payload.find(
              ({ id }) => id === state.selectedAppointment?.id,
            ) ?? state.selectedAppointment
        }
      })
      .addCase(fetchMyAppointments.rejected, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return
        state.listStatus = 'failed'
        state.listError =
          action.payload ?? { message: 'Appointments could not be loaded.' }
      })
      .addCase(bookAppointment.pending, (state) => {
        state.isBooking = true
        state.bookingError = null
      })
      .addCase(bookAppointment.fulfilled, (state, action) => {
        state.isBooking = false
        state.selectedAppointment = action.payload
        if (
          state.statusFilter === null ||
          state.statusFilter === action.payload.status
        ) {
          replaceAppointment(state.appointments, action.payload)
        }
      })
      .addCase(bookAppointment.rejected, (state, action) => {
        state.isBooking = false
        if (action.meta.condition) return
        state.bookingError =
          action.payload ?? { message: 'Appointment booking failed.' }
      })
      .addCase(payForAppointment.pending, (state) => {
        state.isPaying = true
        state.paymentError = null
        state.paymentResult = null
      })
      .addCase(payForAppointment.fulfilled, (state, action) => {
        state.isPaying = false
        state.paymentResult = action.payload
        const appointment = state.appointments.find(
          ({ id }) => id === action.payload.appointmentId,
        )
        if (appointment) {
          appointment.status = action.payload.status
          appointment.paymentStatus = action.payload.paymentStatus
        }
        if (
          state.statusFilter !== null &&
          state.statusFilter !== action.payload.status
        ) {
          state.appointments = state.appointments.filter(
            ({ id }) => id !== action.payload.appointmentId,
          )
        }
        if (state.selectedAppointment?.id === action.payload.appointmentId) {
          state.selectedAppointment.status = action.payload.status
          state.selectedAppointment.paymentStatus =
            action.payload.paymentStatus
        }
      })
      .addCase(payForAppointment.rejected, (state, action) => {
        state.isPaying = false
        if (action.meta.condition) return
        state.paymentError =
          action.payload ?? { message: 'Payment could not be completed.' }
      })
      .addCase(cancelAppointment.pending, (state, action) => {
        state.cancelingAppointmentId = action.meta.arg
        state.cancellationError = null
      })
      .addCase(cancelAppointment.fulfilled, (state, action) => {
        state.cancelingAppointmentId = null
        const appointment = state.appointments.find(
          ({ id }) => id === action.payload,
        )
        if (appointment) appointment.status = AppointmentStatus.CANCELLED
        if (
          state.statusFilter !== null &&
          state.statusFilter !== AppointmentStatus.CANCELLED
        ) {
          state.appointments = state.appointments.filter(
            ({ id }) => id !== action.payload,
          )
        }
        if (state.selectedAppointment?.id === action.payload) {
          state.selectedAppointment.status = AppointmentStatus.CANCELLED
        }
      })
      .addCase(cancelAppointment.rejected, (state, action) => {
        state.cancelingAppointmentId = null
        if (action.meta.condition) return
        state.cancellationError =
          action.payload ?? { message: 'Appointment cancellation failed.' }
      })
  },
})

export const {
  clearBookingError,
  clearCancellationError,
  clearPaymentError,
  setAppointmentStatusFilter,
  setSelectedAppointment,
} = appointmentSlice.actions
export const appointmentReducer = appointmentSlice.reducer

export const selectAppointments = (state: RootState) => state.appointments.appointments
export const selectAppointmentState = (state: RootState) => state.appointments
export const selectSelectedAppointment = (state: RootState) =>
  state.appointments.selectedAppointment
