import type { Payment } from '../../../types'

export type PaymentMethod = 'UPI' | 'CASH' | 'BANK_TRANSFER' | 'OTHER'

export interface PaymentRequest {
  paymentMethod: PaymentMethod
}

export type PaymentResponse = Payment
