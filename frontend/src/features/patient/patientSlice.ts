import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { RootState } from '../../app/store'
import { ApiClientError } from '../../api/axiosInstance'
import { departmentApi } from './api/departmentApi'
import { doctorApi } from './api/doctorApi'
import type { Department } from './types/departmentTypes'
import type { Doctor } from './types/doctorTypes'

type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

interface ResourceState<T> {
  items: T[]
  status: RequestStatus
  error: string | null
  requestId: string | null
}

interface DoctorResourceState extends ResourceState<Doctor> {
  requestedDepartmentId: number | null
}

interface PatientState {
  departments: ResourceState<Department>
  doctors: DoctorResourceState
}

const initialState: PatientState = {
  departments: {
    items: [],
    status: 'idle',
    error: null,
    requestId: null,
  },
  doctors: {
    items: [],
    status: 'idle',
    error: null,
    requestId: null,
    requestedDepartmentId: null,
  },
}

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.data?.message ?? error.message
  }
  if (error instanceof Error) return error.message
  return 'Unable to load this information. Please try again.'
}

export const fetchDepartments = createAsyncThunk<
  Department[],
  void,
  { rejectValue: string }
>('patient/fetchDepartments', async (_, { rejectWithValue }) => {
  try {
    return await departmentApi.getDepartments()
  } catch (error) {
    return rejectWithValue(getErrorMessage(error))
  }
})

export const fetchDoctors = createAsyncThunk<
  Doctor[],
  number | undefined,
  { rejectValue: string }
>('patient/fetchDoctors', async (departmentId, { rejectWithValue }) => {
  try {
    return await doctorApi.getDoctors(departmentId)
  } catch (error) {
    return rejectWithValue(getErrorMessage(error))
  }
})

const patientSlice = createSlice({
  name: 'patient',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchDepartments.pending, (state, action) => {
        state.departments.status = 'loading'
        state.departments.error = null
        state.departments.requestId = action.meta.requestId
      })
      .addCase(fetchDepartments.fulfilled, (state, action) => {
        if (state.departments.requestId !== action.meta.requestId) return
        state.departments.status = 'succeeded'
        state.departments.items = action.payload
        state.departments.error = null
      })
      .addCase(fetchDepartments.rejected, (state, action) => {
        if (state.departments.requestId !== action.meta.requestId) return
        state.departments.status = 'failed'
        state.departments.error =
          action.payload ?? 'Unable to load departments. Please try again.'
      })
      .addCase(fetchDoctors.pending, (state, action) => {
        state.doctors.status = 'loading'
        state.doctors.items = []
        state.doctors.error = null
        state.doctors.requestId = action.meta.requestId
        state.doctors.requestedDepartmentId = action.meta.arg ?? null
      })
      .addCase(fetchDoctors.fulfilled, (state, action) => {
        if (state.doctors.requestId !== action.meta.requestId) return
        state.doctors.status = 'succeeded'
        state.doctors.items = action.payload
        state.doctors.error = null
      })
      .addCase(fetchDoctors.rejected, (state, action) => {
        if (state.doctors.requestId !== action.meta.requestId) return
        state.doctors.status = 'failed'
        state.doctors.error =
          action.payload ?? 'Unable to load doctors. Please try again.'
      })
  },
})

export const patientReducer = patientSlice.reducer

export const selectDepartments = (state: RootState) => state.patient.departments
export const selectDoctors = (state: RootState) => state.patient.doctors
