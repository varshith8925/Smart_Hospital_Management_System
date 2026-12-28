export type { Appointment } from '../../../types'

export interface BookAppointmentRequest {
  doctorId: number
  appointmentDate: string
  startTime: string
  reason: string
}

export interface BookingSelection {
  doctorId: number
  appointmentDate: string
  startTime: string
  endTime: string
}

export interface AppointmentApiError {
  message: string
  status?: number
  fieldErrors?: Record<string, string> | null
}
