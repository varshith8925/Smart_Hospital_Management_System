import { axiosInstance } from '../../../api/axiosInstance'
import type { DoctorAvailability } from '../types/availabilityTypes'

export const availabilityApi = {
  async getDoctorSlots(
    doctorId: number,
    date: string,
    signal?: AbortSignal,
  ): Promise<DoctorAvailability> {
    const response = await axiosInstance.get<
      | DoctorAvailability
      | Array<{ startTime: string; endTime: string; available: boolean }>
    >(
      `/doctors/${doctorId}/slots`,
      { params: { date }, signal, skipAuth: true },
    )
    return Array.isArray(response.data)
      ? { doctorId, date, onLeave: false, slots: response.data }
      : response.data
  },
}
