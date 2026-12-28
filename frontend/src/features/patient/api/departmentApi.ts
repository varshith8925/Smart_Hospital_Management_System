import { axiosInstance } from '../../../api/axiosInstance'
import type { Department } from '../types/departmentTypes'

export const departmentApi = {
  async getDepartments(): Promise<Department[]> {
    const response = await axiosInstance.get<Department[]>('/departments', {
      skipAuth: true,
    })
    return response.data
  },
}
