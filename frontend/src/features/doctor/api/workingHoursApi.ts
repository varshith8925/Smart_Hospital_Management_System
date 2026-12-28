import { axiosInstance } from '../../../api/axiosInstance'
import type { WorkingHour } from '../types/workingHoursTypes'

export const workingHoursApi = {
  async getWorkingHours(): Promise<WorkingHour[]> {
    const response = await axiosInstance.get<WorkingHour[]>(
      '/doctor/working-hours',
    )
    return response.data
  },

  async replaceWorkingHours(schedule: WorkingHour[]): Promise<void> {
    await axiosInstance.put('/doctor/working-hours', schedule)
  },
}
