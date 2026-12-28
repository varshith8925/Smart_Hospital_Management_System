import { axiosInstance } from '../../../api/axiosInstance'
import type { AdminDashboardSummary } from '../types/adminTypes'

export const adminDashboardApi = {
  async getSummary(signal?: AbortSignal): Promise<AdminDashboardSummary> {
    const response = await axiosInstance.get<AdminDashboardSummary>(
      '/admin/dashboard/summary',
      { signal },
    )
    return response.data
  },
}
