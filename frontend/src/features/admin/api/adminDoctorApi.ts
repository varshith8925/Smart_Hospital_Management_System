import { axiosInstance } from '../../../api/axiosInstance'
import { departmentApi } from '../../patient/api/departmentApi'
import type {
  AdminDepartment,
  AdminDoctor,
  CreateAdminDoctorRequest,
} from '../types/adminTypes'

export const adminDoctorApi = {
  async getDoctors(): Promise<AdminDoctor[]> {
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
    }>>('/admin/doctors')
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

  getDepartments(): Promise<AdminDepartment[]> {
    return departmentApi.getDepartments()
  },

  async createDoctor(request: CreateAdminDoctorRequest): Promise<void> {
    await axiosInstance.post<unknown>('/admin/doctors', request)
  },

  async updateDoctorStatus(
    doctorId: number,
    active: boolean,
  ): Promise<void> {
    await axiosInstance.put(`/admin/doctors/${doctorId}/status`, { active })
  },
}
