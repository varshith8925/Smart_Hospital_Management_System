import { configureStore } from '@reduxjs/toolkit'
import { setAuthSessionCallbacks } from '../api/axiosInstance'
import {
  authReducer,
  authSessionExpired,
  tokensRotated,
} from '../features/auth/authSlice'
import { patientReducer } from '../features/patient/patientSlice'
import { appointmentReducer } from '../features/appointments/appointmentSlice'
import { doctorReducer } from '../features/doctor/doctorSlice'
import { prescriptionReducer } from '../features/prescriptions/prescriptionSlice'
import { adminReducer } from '../features/admin/adminSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    patient: patientReducer,
    appointments: appointmentReducer,
    doctor: doctorReducer,
    prescriptions: prescriptionReducer,
    admin: adminReducer,
  },
})

setAuthSessionCallbacks({
  onTokensRotated: (tokens) => store.dispatch(tokensRotated(tokens)),
  onSessionExpired: () => store.dispatch(authSessionExpired()),
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
