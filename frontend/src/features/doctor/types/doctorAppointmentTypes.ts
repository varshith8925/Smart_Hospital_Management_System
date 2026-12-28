import type { Appointment, AppointmentStatus } from '../../../types'

// The doctor endpoint has no separate schema in the contract; reuse the documented appointment shape.
export type DoctorAppointment = Appointment

export interface UpdateDoctorAppointmentStatusRequest {
  appointmentId: number
  status: AppointmentStatus
}
