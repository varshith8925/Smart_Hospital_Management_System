export enum Role {
  PATIENT = 'PATIENT',
  DOCTOR = 'DOCTOR',
  ADMIN = 'ADMIN',
}

export enum AppointmentStatus {
  PENDING_PAYMENT = 'PENDING_PAYMENT',
  CONFIRMED = 'CONFIRMED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  RESCHEDULED = 'RESCHEDULED',
}

export enum PaymentStatus {
  UNPAID = 'UNPAID',
  PAID = 'PAID',
  REFUNDED = 'REFUNDED',
}

export enum LeaveStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum DayOfWeek {
  MONDAY = 'MONDAY',
  TUESDAY = 'TUESDAY',
  WEDNESDAY = 'WEDNESDAY',
  THURSDAY = 'THURSDAY',
  FRIDAY = 'FRIDAY',
  SATURDAY = 'SATURDAY',
  SUNDAY = 'SUNDAY',
}

export interface User {
  id: number
  name: string
  email: string
  role: Role
  phone?: string
}

export interface Doctor {
  doctorId: number
  userId: number
  name: string
  email: string
  departmentId: number
  departmentName: string
  specialization: string
  consultationFee: number
  slotDurationMins: number
  active: boolean
}

export interface Department {
  id: number
  name: string
  description: string
}

export interface Appointment {
  id: number
  patientId: number
  patientName: string
  doctorId: number
  doctorName: string
  departmentName: string
  appointmentDate: string
  startTime: string
  endTime: string
  status: AppointmentStatus
  paymentStatus: PaymentStatus
  amount: number
  reason: string
}

export interface Prescription {
  [field: string]: unknown
}

export interface LeaveRequest {
  [field: string]: unknown
}

export interface Payment {
  appointmentId: number
  status: AppointmentStatus
  paymentStatus: PaymentStatus
  transactionRef: string
  amountPaid: number
}

export interface ApiErrorResponse {
  timestamp: string
  status: number
  error: string
  message: string
  fieldErrors: Record<string, string> | null
}
