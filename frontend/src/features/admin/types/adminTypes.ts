import type { LeaveStatus } from '../../../types'
import type { Department, Doctor } from '../../../types'

export interface AdminDashboardSummary {
  totalDoctors: number
  totalPatients: number
  totalAppointments: number
  pendingLeaveRequests: number
  totalRevenue: number
  visitsByDepartment: {
    departmentName: string
    visitCount: number
  }[]
  visitsByDoctor: {
    doctorName: string
    visitCount: number
  }[]
}

export interface CreateAdminDoctorRequest {
  name: string
  email: string
  password: string
  phone: string
  departmentId: number
  specialization: string
  consultationFee: number
  slotDurationMins: number
  monthlyLeaveLimit: number
}

export type AdminDoctor = Doctor
export type AdminDepartment = Department

export interface AdminLeaveRequest {
  id: number
  doctorId: number
  doctorName: string
  departmentName: string
  startDate: string
  endDate: string
  reason: string
  status: LeaveStatus
  adminComment: string | null
  monthlyLeavesUsed: number
  monthlyLeaveLimit: number
  conflictingAppointmentCount: number
}

export interface AdminLeaveDecisionRequest {
  leaveId: number
  status: LeaveStatus.APPROVED | LeaveStatus.REJECTED
  adminComment: string
}

export interface RescheduleAppointmentRequest {
  newDoctorId: number
  newDate: string
  newStartTime: string
}

export interface RescheduleAppointmentSubmission {
  appointmentId: number
  request: RescheduleAppointmentRequest
}

export interface AdminApiError {
  message: string
  status?: number
  fieldErrors?: Record<string, string> | null
}
