import { axiosInstance } from '../../../api/axiosInstance'
import type { LeaveStatus } from '../../../types'
import type {
  AdminLeaveDecisionRequest,
  AdminLeaveRequest,
} from '../types/adminTypes'

export const adminLeaveApi = {
  async getLeaveRequests(
    status: LeaveStatus,
    signal?: AbortSignal,
  ): Promise<AdminLeaveRequest[]> {
    const response = await axiosInstance.get<AdminLeaveRequest[]>(
      '/admin/leaves',
      { params: { status }, signal },
    )
    return response.data
  },

  async decideLeaveRequest(
    request: AdminLeaveDecisionRequest,
  ): Promise<void> {
    await axiosInstance.put(
      `/admin/leaves/${request.leaveId}/decision`,
      { status: request.status, adminComment: request.adminComment },
    )
  },
}
