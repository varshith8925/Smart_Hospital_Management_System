import { axiosInstance } from '../../../api/axiosInstance'
import { availabilityApi } from '../../patient/api/availabilityApi'
import type { DoctorAvailability } from '../../patient/types/availabilityTypes'
import type { RescheduleAppointmentRequest } from '../types/adminTypes'
import type { Appointment, AppointmentStatus } from '../../../types'

export const adminAppointmentApi = {
  async getAppointments(
    status?: AppointmentStatus,
    date?: string,
    signal?: AbortSignal,
  ): Promise<Appointment[]> {
    const response = await axiosInstance.get<Appointment[]>('/admin/appointments', {
      params: {
        ...(status ? { status } : {}),
        ...(date ? { date } : {}),
      },
      signal,
    })
    return response.data
  },
  getDoctorSlots(
    doctorId: number,
    date: string,
    signal?: AbortSignal,
  ): Promise<DoctorAvailability> {
    return availabilityApi.getDoctorSlots(doctorId, date, signal)
  },

  async rescheduleAppointment(
    appointmentId: number,
    request: RescheduleAppointmentRequest,
  ): Promise<void> {
    await axiosInstance.put(
      `/admin/appointments/${appointmentId}/reschedule`,
      request,
    )
  },
}
