import type { DayOfWeek } from '../../../types'

export interface WorkingHour {
  dayOfWeek: DayOfWeek
  startTime: string
  endTime: string
  active: boolean
}
