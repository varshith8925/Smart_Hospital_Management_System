import { axiosInstance } from '../../../api/axiosInstance'
import type {
  DoctorLeaveRequest,
  SubmitDoctorLeaveRequest,
} from '../types/doctorLeaveTypes'

export const doctorLeaveApi = {
  async getLeaveRequests(): Promise<DoctorLeaveRequest[]> {
    const response = await axiosInstance.get<DoctorLeaveRequest[]>(
      '/doctor/leaves',
    )
    return response.data
  },

  async submitLeaveRequest(
    request: SubmitDoctorLeaveRequest,
  ): Promise<DoctorLeaveRequest> {
    const response = await axiosInstance.post<DoctorLeaveRequest>(
      '/doctor/leaves',
      request,
    )
    return response.data
  },
}
