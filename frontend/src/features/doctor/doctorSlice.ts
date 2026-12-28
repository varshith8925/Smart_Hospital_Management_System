import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { ApiClientError } from '../../api/axiosInstance'
import type { RootState } from '../../app/store'
import { doctorAppointmentApi } from './api/doctorAppointmentApi'
import { doctorLeaveApi } from './api/doctorLeaveApi'
import { workingHoursApi } from './api/workingHoursApi'
import type {
  DoctorAppointment,
  UpdateDoctorAppointmentStatusRequest,
} from './types/doctorAppointmentTypes'
import type {
  DoctorLeaveRequest,
  SubmitDoctorLeaveRequest,
} from './types/doctorLeaveTypes'
import type { WorkingHour } from './types/workingHoursTypes'

export type DoctorRequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

export interface DoctorApiError {
  message: string
  status?: number
  fieldErrors?: Record<string, string> | null
}

interface AppointmentQuery {
  items: DoctorAppointment[]
  status: DoctorRequestStatus
  error: DoctorApiError | null
  requestId: string | null
}

interface DoctorState {
  appointmentQueries: Record<string, AppointmentQuery>
  updatingAppointmentIds: number[]
  appointmentStatusErrors: Record<number, DoctorApiError>
  workingHours: WorkingHour[]
  workingHoursStatus: DoctorRequestStatus
  workingHoursError: DoctorApiError | null
  workingHoursRequestId: string | null
  hasLoadedWorkingHours: boolean
  isSavingWorkingHours: boolean
  leaveRequests: DoctorLeaveRequest[]
  leavesStatus: DoctorRequestStatus
  leavesError: DoctorApiError | null
  leavesRequestId: string | null
  isSubmittingLeave: boolean
  submitLeaveError: DoctorApiError | null
}

const initialState: DoctorState = {
  appointmentQueries: {},
  updatingAppointmentIds: [],
  appointmentStatusErrors: {},
  workingHours: [],
  workingHoursStatus: 'idle',
  workingHoursError: null,
  workingHoursRequestId: null,
  hasLoadedWorkingHours: false,
  isSavingWorkingHours: false,
  leaveRequests: [],
  leavesStatus: 'idle',
  leavesError: null,
  leavesRequestId: null,
  isSubmittingLeave: false,
  submitLeaveError: null,
}

function appointmentQueryKey(date?: string): string {
  return date ?? 'all'
}

function getDoctorApiError(error: unknown): DoctorApiError {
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

export const fetchDoctorAppointments = createAsyncThunk<
  { date?: string; items: DoctorAppointment[] },
  string | undefined,
  { state: RootState; rejectValue: DoctorApiError }
>(
  'doctor/fetchAppointments',
  async (date, { rejectWithValue }) => {
    try {
      return { date, items: await doctorAppointmentApi.getAppointments(date) }
    } catch (error) {
      return rejectWithValue(getDoctorApiError(error))
    }
  },
  {
    condition: (date, { getState }) =>
      getState().doctor.appointmentQueries[appointmentQueryKey(date)]
        ?.status !== 'loading',
  },
)

export const updateDoctorAppointmentStatus = createAsyncThunk<
  UpdateDoctorAppointmentStatusRequest,
  UpdateDoctorAppointmentStatusRequest,
  { state: RootState; rejectValue: DoctorApiError }
>(
  'doctor/updateAppointmentStatus',
  async ({ appointmentId, status }, { rejectWithValue }) => {
    try {
      await doctorAppointmentApi.updateAppointmentStatus(appointmentId, status)
      return { appointmentId, status }
    } catch (error) {
      return rejectWithValue(getDoctorApiError(error))
    }
  },
  {
    condition: ({ appointmentId }, { getState }) =>
      !getState().doctor.updatingAppointmentIds.includes(appointmentId),
  },
)

export const fetchWorkingHours = createAsyncThunk<
  WorkingHour[],
  void,
  { rejectValue: DoctorApiError }
>('doctor/fetchWorkingHours', async (_, { rejectWithValue }) => {
  try {
    return await workingHoursApi.getWorkingHours()
  } catch (error) {
    return rejectWithValue(getDoctorApiError(error))
  }
})

export const replaceWorkingHours = createAsyncThunk<
  WorkingHour[],
  WorkingHour[],
  { state: RootState; rejectValue: DoctorApiError }
>(
  'doctor/replaceWorkingHours',
  async (schedule, { rejectWithValue }) => {
    try {
      await workingHoursApi.replaceWorkingHours(schedule)
      return schedule
    } catch (error) {
      return rejectWithValue(getDoctorApiError(error))
    }
  },
  {
    condition: (_, { getState }) =>
      !getState().doctor.isSavingWorkingHours,
  },
)

export const fetchDoctorLeaves = createAsyncThunk<
  DoctorLeaveRequest[],
  void,
  { state: RootState; rejectValue: DoctorApiError }
>(
  'doctor/fetchLeaves',
  async (_, { rejectWithValue }) => {
    try {
      return await doctorLeaveApi.getLeaveRequests()
    } catch (error) {
      return rejectWithValue(getDoctorApiError(error))
    }
  },
  {
    condition: (_, { getState }) => getState().doctor.leavesStatus !== 'loading',
  },
)

export const submitDoctorLeave = createAsyncThunk<
  DoctorLeaveRequest,
  SubmitDoctorLeaveRequest,
  { state: RootState; rejectValue: DoctorApiError }
>(
  'doctor/submitLeave',
  async (request, { rejectWithValue }) => {
    try {
      return await doctorLeaveApi.submitLeaveRequest(request)
    } catch (error) {
      return rejectWithValue(getDoctorApiError(error))
    }
  },
  {
    condition: (_, { getState }) => !getState().doctor.isSubmittingLeave,
  },
)

const emptyQuery: AppointmentQuery = {
  items: [],
  status: 'idle',
  error: null,
  requestId: null,
}

function findAppointmentQuery(
  state: DoctorState,
  date?: string,
): AppointmentQuery {
  return (
    state.appointmentQueries[appointmentQueryKey(date)] ??
    emptyQuery
  )
}

function removeUpdatingAppointment(
  state: DoctorState,
  appointmentId: number,
): void {
  state.updatingAppointmentIds = state.updatingAppointmentIds.filter(
    (id) => id !== appointmentId,
  )
}

const doctorSlice = createSlice({
  name: 'doctor',
  initialState,
  reducers: {
    clearAppointmentStatusError(state, action: { payload: number }) {
      delete state.appointmentStatusErrors[action.payload]
    },
    clearWorkingHoursError(state) {
      state.workingHoursError = null
    },
    clearSubmitLeaveError(state) {
      state.submitLeaveError = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDoctorAppointments.pending, (state, action) => {
        const key = appointmentQueryKey(action.meta.arg)
        const query = findAppointmentQuery(state, action.meta.arg)
        state.appointmentQueries[key] = {
          ...query,
          status: 'loading',
          error: null,
          requestId: action.meta.requestId,
        }
      })
      .addCase(fetchDoctorAppointments.fulfilled, (state, action) => {
        const key = appointmentQueryKey(action.payload.date)
        const query = state.appointmentQueries[key]
        if (!query || query.requestId !== action.meta.requestId) return
        query.items = action.payload.items
        query.status = 'succeeded'
        query.error = null
      })
      .addCase(fetchDoctorAppointments.rejected, (state, action) => {
        if (action.meta.condition) return
        const key = appointmentQueryKey(action.meta.arg)
        const query = state.appointmentQueries[key]
        if (!query || query.requestId !== action.meta.requestId) return
        query.status = 'failed'
        query.error = action.payload ?? {
          message: 'Unable to load appointments.',
        }
      })
      .addCase(updateDoctorAppointmentStatus.pending, (state, action) => {
        const { appointmentId } = action.meta.arg
        state.updatingAppointmentIds.push(appointmentId)
        delete state.appointmentStatusErrors[appointmentId]
      })
      .addCase(updateDoctorAppointmentStatus.fulfilled, (state, action) => {
        removeUpdatingAppointment(state, action.payload.appointmentId)
        Object.values(state.appointmentQueries).forEach((query) => {
          const appointment = query.items.find(
            ({ id }) => id === action.payload.appointmentId,
          )
          if (appointment) appointment.status = action.payload.status
        })
      })
      .addCase(updateDoctorAppointmentStatus.rejected, (state, action) => {
        const { appointmentId } = action.meta.arg
        removeUpdatingAppointment(state, appointmentId)
        if (action.meta.condition) return
        state.appointmentStatusErrors[appointmentId] = action.payload ?? {
          message: 'Unable to update appointment status.',
        }
      })
      .addCase(fetchWorkingHours.pending, (state, action) => {
        state.workingHoursStatus = 'loading'
        state.workingHoursError = null
        state.workingHoursRequestId = action.meta.requestId
      })
      .addCase(fetchWorkingHours.fulfilled, (state, action) => {
        if (state.workingHoursRequestId !== action.meta.requestId) return
        state.workingHours = action.payload
        state.workingHoursStatus = 'succeeded'
        state.workingHoursError = null
        state.hasLoadedWorkingHours = true
      })
      .addCase(fetchWorkingHours.rejected, (state, action) => {
        if (state.workingHoursRequestId !== action.meta.requestId) return
        state.workingHoursStatus = 'failed'
        state.workingHoursError = action.payload ?? {
          message: 'Unable to load working hours.',
        }
      })
      .addCase(replaceWorkingHours.pending, (state) => {
        state.isSavingWorkingHours = true
        state.workingHoursError = null
      })
      .addCase(replaceWorkingHours.fulfilled, (state, action) => {
        state.isSavingWorkingHours = false
        state.workingHours = action.payload
        state.workingHoursStatus = 'succeeded'
        state.workingHoursRequestId = null
        state.hasLoadedWorkingHours = true
      })
      .addCase(replaceWorkingHours.rejected, (state, action) => {
        state.isSavingWorkingHours = false
        if (action.meta.condition) return
        state.workingHoursError = action.payload ?? {
          message: 'Unable to save working hours.',
        }
      })
      .addCase(fetchDoctorLeaves.pending, (state, action) => {
        state.leavesStatus = 'loading'
        state.leavesError = null
        state.leavesRequestId = action.meta.requestId
      })
      .addCase(fetchDoctorLeaves.fulfilled, (state, action) => {
        if (state.leavesRequestId !== action.meta.requestId) return
        state.leaveRequests = action.payload
        state.leavesStatus = 'succeeded'
        state.leavesError = null
      })
      .addCase(fetchDoctorLeaves.rejected, (state, action) => {
        if (action.meta.condition || state.leavesRequestId !== action.meta.requestId) {
          return
        }
        state.leavesStatus = 'failed'
        state.leavesError = action.payload ?? {
          message: 'Unable to load leave requests.',
        }
      })
      .addCase(submitDoctorLeave.pending, (state) => {
        state.isSubmittingLeave = true
        state.submitLeaveError = null
      })
      .addCase(submitDoctorLeave.fulfilled, (state, action) => {
        state.isSubmittingLeave = false
        state.leavesRequestId = null
        state.leavesStatus = 'succeeded'
        state.leaveRequests = [
          action.payload,
          ...state.leaveRequests.filter(({ id }) => id !== action.payload.id),
        ]
      })
      .addCase(submitDoctorLeave.rejected, (state, action) => {
        state.isSubmittingLeave = false
        if (action.meta.condition) return
        state.submitLeaveError = action.payload ?? {
          message: 'Unable to submit the leave request.',
        }
      })
  },
})

export const {
  clearAppointmentStatusError,
  clearSubmitLeaveError,
  clearWorkingHoursError,
} = doctorSlice.actions

export const doctorReducer = doctorSlice.reducer
export const selectDoctorState = (state: RootState) => state.doctor
export const selectDoctorAppointments = (
  state: RootState,
  date?: string,
): AppointmentQuery => findAppointmentQuery(state.doctor, date)
export const selectWorkingHours = (state: RootState) => state.doctor.workingHours
export const selectLeaveRequests = (state: RootState) =>
  state.doctor.leaveRequests
