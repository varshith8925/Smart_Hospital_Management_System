import type { LeaveStatus } from '../../../types'

export interface DoctorLeaveRequest {
  id: number
  doctorId: number
  doctorName: string
  startDate: string
  endDate: string
  reason: string
  status: LeaveStatus
  adminComment: string | null
}

export interface SubmitDoctorLeaveRequest {
  startDate: string
  endDate: string
  reason: string
}
