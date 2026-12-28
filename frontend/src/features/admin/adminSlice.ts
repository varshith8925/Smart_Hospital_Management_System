import { createAsyncThunk, createSlice, isAnyOf } from '@reduxjs/toolkit'
import { ApiClientError } from '../../api/axiosInstance'
import type { RootState } from '../../app/store'
import { authSessionExpired, loginUser, logoutUser } from '../auth/authSlice'
import { LeaveStatus } from '../../types'
import { adminAppointmentApi } from './api/adminAppointmentApi'
import { adminDashboardApi } from './api/adminDashboardApi'
import { adminDoctorApi } from './api/adminDoctorApi'
import { adminLeaveApi } from './api/adminLeaveApi'
import type {
  AdminApiError,
  AdminDashboardSummary,
  AdminDepartment,
  AdminDoctor,
  AdminLeaveDecisionRequest,
  AdminLeaveRequest,
  CreateAdminDoctorRequest,
  RescheduleAppointmentSubmission,
} from './types/adminTypes'

type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

interface AdminResource<T> {
  items: T[]
  status: RequestStatus
  error: AdminApiError | null
  requestId: string | null
}

interface AdminState {
  dashboard: {
    data: AdminDashboardSummary | null
    status: RequestStatus
    error: AdminApiError | null
    requestId: string | null
  }
  doctors: AdminResource<AdminDoctor>
  departments: AdminResource<AdminDepartment>
  isCreatingDoctor: boolean
  createDoctorError: AdminApiError | null
  updatingDoctorIds: number[]
  doctorStatusErrors: Record<number, AdminApiError>
  leaveLists: Record<LeaveStatus, AdminResource<AdminLeaveRequest>>
  decidingLeaveIds: number[]
  leaveDecisionErrors: Record<number, AdminApiError>
  isReschedulingAppointment: boolean
  rescheduleError: AdminApiError | null
}

function emptyResource<T>(): AdminResource<T> {
  return { items: [], status: 'idle', error: null, requestId: null }
}

function createInitialState(): AdminState {
  return {
    dashboard: {
      data: null,
      status: 'idle',
      error: null,
      requestId: null,
    },
    doctors: emptyResource(),
    departments: emptyResource(),
    isCreatingDoctor: false,
    createDoctorError: null,
    updatingDoctorIds: [],
    doctorStatusErrors: {},
    leaveLists: {
      [LeaveStatus.PENDING]: emptyResource(),
      [LeaveStatus.APPROVED]: emptyResource(),
      [LeaveStatus.REJECTED]: emptyResource(),
    },
    decidingLeaveIds: [],
    leaveDecisionErrors: {},
    isReschedulingAppointment: false,
    rescheduleError: null,
  }
}

const initialState = createInitialState()

function toAdminError(error: unknown): AdminApiError {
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

export const fetchAdminDashboard = createAsyncThunk<
  AdminDashboardSummary,
  boolean | undefined,
  { state: RootState; rejectValue: AdminApiError }
>(
  'admin/fetchDashboard',
  async (_, { signal, rejectWithValue }) => {
    try {
      return await adminDashboardApi.getSummary(signal)
    } catch (error) {
      return rejectWithValue(toAdminError(error))
    }
  },
  {
    condition: (force, { getState }) => {
      const { status } = getState().admin.dashboard
      return status !== 'loading' && (force === true || status !== 'succeeded')
    },
  },
)

export const fetchAdminDoctors = createAsyncThunk<
  AdminDoctor[],
  boolean | undefined,
  { state: RootState; rejectValue: AdminApiError }
>(
  'admin/fetchDoctors',
  async (_, { rejectWithValue }) => {
    try {
      return await adminDoctorApi.getDoctors()
    } catch (error) {
      return rejectWithValue(toAdminError(error))
    }
  },
  {
    condition: (force, { getState }) => {
      const { status } = getState().admin.doctors
      return status !== 'loading' && (force === true || status !== 'succeeded')
    },
  },
)

export const fetchAdminDepartments = createAsyncThunk<
  AdminDepartment[],
  boolean | undefined,
  { state: RootState; rejectValue: AdminApiError }
>(
  'admin/fetchDepartments',
  async (_, { rejectWithValue }) => {
    try {
      return await adminDoctorApi.getDepartments()
    } catch (error) {
      return rejectWithValue(toAdminError(error))
    }
  },
  {
    condition: (force, { getState }) => {
      const { status } = getState().admin.departments
      return status !== 'loading' && (force === true || status !== 'succeeded')
    },
  },
)

export const createAdminDoctor = createAsyncThunk<
  void,
  CreateAdminDoctorRequest,
  { state: RootState; rejectValue: AdminApiError }
>(
  'admin/createDoctor',
  async (request, { rejectWithValue }) => {
    try {
      await adminDoctorApi.createDoctor(request)
    } catch (error) {
      return rejectWithValue(toAdminError(error))
    }
  },
  {
    condition: (_, { getState }) => !getState().admin.isCreatingDoctor,
  },
)

export const updateAdminDoctorStatus = createAsyncThunk<
  { doctorId: number; active: boolean },
  { doctorId: number; active: boolean },
  { state: RootState; rejectValue: AdminApiError }
>(
  'admin/updateDoctorStatus',
  async ({ doctorId, active }, { rejectWithValue }) => {
    try {
      await adminDoctorApi.updateDoctorStatus(doctorId, active)
      return { doctorId, active }
    } catch (error) {
      return rejectWithValue(toAdminError(error))
    }
  },
  {
    condition: ({ doctorId }, { getState }) =>
      !getState().admin.updatingDoctorIds.includes(doctorId),
  },
)

export const fetchAdminLeaveRequests = createAsyncThunk<
  { status: LeaveStatus; items: AdminLeaveRequest[] },
  { status: LeaveStatus; force?: boolean },
  { state: RootState; rejectValue: AdminApiError }
>(
  'admin/fetchLeaveRequests',
  async ({ status }, { signal, rejectWithValue }) => {
    try {
      return {
        status,
        items: await adminLeaveApi.getLeaveRequests(status, signal),
      }
    } catch (error) {
      return rejectWithValue(toAdminError(error))
    }
  },
  {
    condition: ({ status, force }, { getState }) => {
      const resource = getState().admin.leaveLists[status]
      return (
        resource.status !== 'loading' &&
        (force === true || resource.status !== 'succeeded')
      )
    },
  },
)

export const decideAdminLeaveRequest = createAsyncThunk<
  AdminLeaveDecisionRequest,
  AdminLeaveDecisionRequest,
  { state: RootState; rejectValue: AdminApiError }
>(
  'admin/decideLeaveRequest',
  async (request, { rejectWithValue }) => {
    try {
      await adminLeaveApi.decideLeaveRequest(request)
      return request
    } catch (error) {
      return rejectWithValue(toAdminError(error))
    }
  },
  {
    condition: ({ leaveId }, { getState }) =>
      !getState().admin.decidingLeaveIds.includes(leaveId),
  },
)

export const rescheduleAdminAppointment = createAsyncThunk<
  RescheduleAppointmentSubmission,
  RescheduleAppointmentSubmission,
  { state: RootState; rejectValue: AdminApiError }
>(
  'admin/rescheduleAppointment',
  async ({ appointmentId, request }, { rejectWithValue }) => {
    try {
      await adminAppointmentApi.rescheduleAppointment(
        appointmentId,
        request,
      )
      return { appointmentId, request }
    } catch (error) {
      return rejectWithValue(toAdminError(error))
    }
  },
  {
    condition: (_, { getState }) =>
      !getState().admin.isReschedulingAppointment,
  },
)

function removeId(ids: number[], id: number): number[] {
  return ids.filter((value) => value !== id)
}

const adminSlice = createSlice({
  name: 'admin',
  initialState,
  reducers: {
    clearAdminCreateDoctorError(state) {
      state.createDoctorError = null
    },
    clearAdminRescheduleError(state) {
      state.rescheduleError = null
    },
    clearAdminDoctorStatusError(state, action: { payload: number }) {
      delete state.doctorStatusErrors[action.payload]
    },
    clearAdminLeaveDecisionError(state, action: { payload: number }) {
      delete state.leaveDecisionErrors[action.payload]
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminDashboard.pending, (state, action) => {
        state.dashboard.status = 'loading'
        state.dashboard.error = null
        state.dashboard.requestId = action.meta.requestId
      })
      .addCase(fetchAdminDashboard.fulfilled, (state, action) => {
        if (state.dashboard.requestId !== action.meta.requestId) return
        state.dashboard.data = action.payload
        state.dashboard.status = 'succeeded'
        state.dashboard.error = null
      })
      .addCase(fetchAdminDashboard.rejected, (state, action) => {
        if (
          action.meta.condition ||
          state.dashboard.requestId !== action.meta.requestId
        ) {
          return
        }
        state.dashboard.status = 'failed'
        state.dashboard.error = action.payload ?? {
          message: 'Unable to load the dashboard summary.',
        }
      })
      .addCase(fetchAdminDoctors.pending, (state, action) => {
        state.doctors.status = 'loading'
        state.doctors.error = null
        state.doctors.requestId = action.meta.requestId
      })
      .addCase(fetchAdminDoctors.fulfilled, (state, action) => {
        if (state.doctors.requestId !== action.meta.requestId) return
        state.doctors.items = action.payload
        state.doctors.status = 'succeeded'
        state.doctors.error = null
      })
      .addCase(fetchAdminDoctors.rejected, (state, action) => {
        if (
          action.meta.condition ||
          state.doctors.requestId !== action.meta.requestId
        ) {
          return
        }
        state.doctors.status = 'failed'
        state.doctors.error = action.payload ?? {
          message: 'Unable to load doctors.',
        }
      })
      .addCase(fetchAdminDepartments.pending, (state, action) => {
        state.departments.status = 'loading'
        state.departments.error = null
        state.departments.requestId = action.meta.requestId
      })
      .addCase(fetchAdminDepartments.fulfilled, (state, action) => {
        if (state.departments.requestId !== action.meta.requestId) return
        state.departments.items = action.payload
        state.departments.status = 'succeeded'
        state.departments.error = null
      })
      .addCase(fetchAdminDepartments.rejected, (state, action) => {
        if (
          action.meta.condition ||
          state.departments.requestId !== action.meta.requestId
        ) {
          return
        }
        state.departments.status = 'failed'
        state.departments.error = action.payload ?? {
          message: 'Unable to load departments.',
        }
      })
      .addCase(createAdminDoctor.pending, (state) => {
        state.isCreatingDoctor = true
        state.createDoctorError = null
      })
      .addCase(createAdminDoctor.fulfilled, (state) => {
        state.isCreatingDoctor = false
        state.doctors.status = 'idle'
        state.doctors.requestId = null
        state.createDoctorError = null
      })
      .addCase(createAdminDoctor.rejected, (state, action) => {
        state.isCreatingDoctor = false
        if (action.meta.condition) return
        state.createDoctorError = action.payload ?? {
          message: 'Unable to create the doctor.',
        }
      })
      .addCase(updateAdminDoctorStatus.pending, (state, action) => {
        state.updatingDoctorIds.push(action.meta.arg.doctorId)
        delete state.doctorStatusErrors[action.meta.arg.doctorId]
      })
      .addCase(updateAdminDoctorStatus.fulfilled, (state, action) => {
        state.updatingDoctorIds = removeId(
          state.updatingDoctorIds,
          action.payload.doctorId,
        )
        const doctor = state.doctors.items.find(
          (item) => item.doctorId === action.payload.doctorId,
        )
        if (doctor) doctor.active = action.payload.active
      })
      .addCase(updateAdminDoctorStatus.rejected, (state, action) => {
        const doctorId = action.meta.arg.doctorId
        state.updatingDoctorIds = removeId(state.updatingDoctorIds, doctorId)
        if (action.meta.condition) return
        state.doctorStatusErrors[doctorId] = action.payload ?? {
          message: 'Unable to update the doctor status.',
        }
      })
      .addCase(fetchAdminLeaveRequests.pending, (state, action) => {
        const list = state.leaveLists[action.meta.arg.status]
        list.status = 'loading'
        list.error = null
        list.requestId = action.meta.requestId
      })
      .addCase(fetchAdminLeaveRequests.fulfilled, (state, action) => {
        const list = state.leaveLists[action.payload.status]
        if (list.requestId !== action.meta.requestId) return
        list.items = action.payload.items
        list.status = 'succeeded'
        list.error = null
      })
      .addCase(fetchAdminLeaveRequests.rejected, (state, action) => {
        if (action.meta.condition) return
        const list = state.leaveLists[action.meta.arg.status]
        if (list.requestId !== action.meta.requestId) return
        list.status = 'failed'
        list.error = action.payload ?? {
          message: 'Unable to load leave requests.',
        }
      })
      .addCase(decideAdminLeaveRequest.pending, (state, action) => {
        state.decidingLeaveIds.push(action.meta.arg.leaveId)
        delete state.leaveDecisionErrors[action.meta.arg.leaveId]
      })
      .addCase(decideAdminLeaveRequest.fulfilled, (state, action) => {
        const { leaveId, status, adminComment } = action.payload
        state.decidingLeaveIds = removeId(state.decidingLeaveIds, leaveId)
        Object.values(state.leaveLists).forEach((list) => {
          const request = list.items.find((item) => item.id === leaveId)
          if (request) {
            request.status = status
            request.adminComment = adminComment
          }
        })
      })
      .addCase(decideAdminLeaveRequest.rejected, (state, action) => {
        const leaveId = action.meta.arg.leaveId
        state.decidingLeaveIds = removeId(state.decidingLeaveIds, leaveId)
        if (action.meta.condition) return
        state.leaveDecisionErrors[leaveId] = action.payload ?? {
          message: 'Unable to update the leave request.',
        }
      })
      .addCase(rescheduleAdminAppointment.pending, (state) => {
        state.isReschedulingAppointment = true
        state.rescheduleError = null
      })
      .addCase(rescheduleAdminAppointment.fulfilled, (state) => {
        state.isReschedulingAppointment = false
        state.rescheduleError = null
      })
      .addCase(rescheduleAdminAppointment.rejected, (state, action) => {
        state.isReschedulingAppointment = false
        if (action.meta.condition) return
        state.rescheduleError = action.payload ?? {
          message: 'Unable to reschedule the appointment.',
        }
      })
      .addMatcher(
        isAnyOf(
          authSessionExpired,
          loginUser.fulfilled,
          logoutUser.fulfilled,
          logoutUser.rejected,
        ),
        () => createInitialState(),
      )
  },
})

export const {
  clearAdminCreateDoctorError,
  clearAdminDoctorStatusError,
  clearAdminLeaveDecisionError,
  clearAdminRescheduleError,
} = adminSlice.actions

export const adminReducer = adminSlice.reducer
export const selectAdminDashboard = (state: RootState) => state.admin.dashboard
export const selectAdminDoctors = (state: RootState) => state.admin.doctors
export const selectAdminDepartments = (state: RootState) =>
  state.admin.departments
export const selectAdminState = (state: RootState) => state.admin
export const selectAdminLeaveList = (state: RootState, status: LeaveStatus) =>
  state.admin.leaveLists[status]
