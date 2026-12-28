import { createAsyncThunk, createSlice, isAnyOf } from '@reduxjs/toolkit'
import { ApiClientError } from '../../api/axiosInstance'
import type { RootState } from '../../app/store'
import {
  authSessionExpired,
  loginUser,
  logoutUser,
} from '../auth/authSlice'
import { prescriptionApi } from './api/prescriptionApi'
import type {
  CreateDoctorPrescriptionRequest,
  PatientPrescription,
  PrescriptionApiError,
} from './types/prescriptionTypes'

type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

interface PrescriptionState {
  patientList: {
    items: PatientPrescription[]
    status: RequestStatus
    error: PrescriptionApiError | null
    requestId: string | null
  }
  submission: {
    status: RequestStatus
    error: PrescriptionApiError | null
  }
}

const initialPatientList: PrescriptionState['patientList'] = {
  items: [],
  status: 'idle',
  error: null,
  requestId: null,
}

const initialState: PrescriptionState = {
  patientList: initialPatientList,
  submission: { status: 'idle', error: null },
}

function toPrescriptionError(error: unknown): PrescriptionApiError {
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

export const fetchPatientPrescriptions = createAsyncThunk<
  PatientPrescription[],
  boolean | undefined,
  { state: RootState; rejectValue: PrescriptionApiError }
>(
  'prescriptions/fetchPatient',
  async (_, { signal, rejectWithValue }) => {
    try {
      return await prescriptionApi.getPatientPrescriptions(signal)
    } catch (error) {
      return rejectWithValue(toPrescriptionError(error))
    }
  },
  {
    condition: (force, { getState }) => {
      const status = getState().prescriptions.patientList.status
      return status !== 'loading' && (force === true || status !== 'succeeded')
    },
  },
)

export const createDoctorPrescription = createAsyncThunk<
  void,
  CreateDoctorPrescriptionRequest,
  { state: RootState; rejectValue: PrescriptionApiError }
>(
  'prescriptions/createDoctor',
  async (request, { rejectWithValue }) => {
    try {
      await prescriptionApi.createDoctorPrescription(request)
    } catch (error) {
      return rejectWithValue(toPrescriptionError(error))
    }
  },
  {
    condition: (_, { getState }) =>
      getState().prescriptions.submission.status !== 'loading',
  },
)

const prescriptionSlice = createSlice({
  name: 'prescriptions',
  initialState,
  reducers: {
    clearPrescriptionSubmission(state) {
      state.submission = { status: 'idle', error: null }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPatientPrescriptions.pending, (state, action) => {
        state.patientList.status = 'loading'
        state.patientList.error = null
        state.patientList.requestId = action.meta.requestId
      })
      .addCase(fetchPatientPrescriptions.fulfilled, (state, action) => {
        if (state.patientList.requestId !== action.meta.requestId) return
        state.patientList.items = action.payload
        state.patientList.status = 'succeeded'
        state.patientList.error = null
      })
      .addCase(fetchPatientPrescriptions.rejected, (state, action) => {
        if (
          action.meta.condition ||
          state.patientList.requestId !== action.meta.requestId
        ) {
          return
        }
        state.patientList.status = 'failed'
        state.patientList.error = action.payload ?? {
          message: 'Unable to load prescriptions.',
        }
      })
      .addCase(createDoctorPrescription.pending, (state) => {
        state.submission.status = 'loading'
        state.submission.error = null
      })
      .addCase(createDoctorPrescription.fulfilled, (state) => {
        state.submission.status = 'succeeded'
        state.submission.error = null
      })
      .addCase(createDoctorPrescription.rejected, (state, action) => {
        if (action.meta.condition) return
        state.submission.status = 'failed'
        state.submission.error = action.payload ?? {
          message: 'Unable to submit the prescription.',
        }
      })
      .addMatcher(
        isAnyOf(
          authSessionExpired,
          loginUser.fulfilled,
          logoutUser.fulfilled,
          logoutUser.rejected,
        ),
        () => initialState,
      )
  },
})

export const { clearPrescriptionSubmission } = prescriptionSlice.actions
export const prescriptionReducer = prescriptionSlice.reducer
export const selectPatientPrescriptionList = (state: RootState) =>
  state.prescriptions.patientList
export const selectPrescriptionSubmission = (state: RootState) =>
  state.prescriptions.submission
