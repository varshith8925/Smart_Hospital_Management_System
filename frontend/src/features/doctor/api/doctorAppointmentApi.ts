import { axiosInstance } from '../../../api/axiosInstance'
import type { AppointmentStatus } from '../../../types'
import type { DoctorAppointment } from '../types/doctorAppointmentTypes'

export const doctorAppointmentApi = {
  async getAppointments(date?: string): Promise<DoctorAppointment[]> {
    const response = await axiosInstance.get<DoctorAppointment[]>(
      '/doctor/appointments',
      { params: date ? { date } : undefined },
    )
    return response.data
  },

  async updateAppointmentStatus(
    appointmentId: number,
    status: AppointmentStatus,
  ): Promise<void> {
    await axiosInstance.put(
      `/doctor/appointments/${appointmentId}/status`,
      { status },
    )
  },
}
