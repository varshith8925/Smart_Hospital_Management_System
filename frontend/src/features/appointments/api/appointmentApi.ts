import { axiosInstance } from '../../../api/axiosInstance'
import type {
  Appointment,
  BookAppointmentRequest,
} from '../types/appointmentTypes'
import type { PaymentMethod, PaymentResponse } from '../types/paymentTypes'
import type { AppointmentStatus } from '../../../types'

export const appointmentApi = {
  async bookAppointment(
    request: BookAppointmentRequest,
  ): Promise<Appointment> {
    const idempotencyKey =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`
    const response = await axiosInstance.post<Appointment>(
      '/appointments',
      request,
      { headers: { 'Idempotency-Key': idempotencyKey } },
    )
    return response.data
  },

  async payAppointment(
    appointmentId: number,
    paymentMethod: PaymentMethod,
  ): Promise<PaymentResponse> {
    const response = await axiosInstance.post<PaymentResponse>(
      `/appointments/${appointmentId}/pay`,
      { paymentMethod },
    )
    return response.data
  },

  async getMyAppointments(
    status?: AppointmentStatus,
  ): Promise<Appointment[]> {
    const response = await axiosInstance.get<Appointment[]>(
      '/appointments/my',
      { params: status ? { status } : undefined },
    )
    return response.data
  },

  async cancelAppointment(appointmentId: number): Promise<void> {
    await axiosInstance.patch(`/appointments/${appointmentId}/cancel`)
  },
}
