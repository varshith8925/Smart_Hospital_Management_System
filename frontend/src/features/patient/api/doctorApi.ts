import { axiosInstance } from '../../../api/axiosInstance'
import type { Doctor } from '../types/doctorTypes'

export const doctorApi = {
  async getDoctors(departmentId?: number): Promise<Doctor[]> {
    const response = await axiosInstance.get<Array<{
      id?: number
      doctorId?: number
      userId?: number
      name: string
      email: string
      departmentId: number
      departmentName: string
      specialization: string
      consultationFee: number
      slotDurationMins: number
      active: boolean
    }>>('/doctors', {
      params:
        departmentId === undefined
          ? undefined
          : { departmentId },
      skipAuth: true,
    })
    return response.data.map((doctor) => {
      const doctorId = doctor.doctorId ?? doctor.id
      if (doctorId === undefined) throw new Error('Doctor response did not include an ID.')
      return {
        ...doctor,
        doctorId,
        userId: doctor.userId ?? doctorId,
      }
    })
  },
}
