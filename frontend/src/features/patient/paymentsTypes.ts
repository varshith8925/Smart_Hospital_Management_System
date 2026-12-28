import type { AppointmentStatus, PaymentStatus } from '../../types'

export interface PaymentHistory {
  appointmentId: number
  appointmentDate: string
  startTime: string
  doctorName: string
  departmentName: string
  appointmentStatus: AppointmentStatus
  paymentStatus: PaymentStatus
  transactionRef: string | null
  amount: number
}
