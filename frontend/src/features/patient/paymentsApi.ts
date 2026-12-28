import { axiosInstance } from '../../api/axiosInstance'
import type { PaymentHistory } from './paymentsTypes'

export const paymentsApi = {
  async getPaymentHistory(signal?: AbortSignal): Promise<PaymentHistory[]> {
    const response = await axiosInstance.get<PaymentHistory[]>('/patient/payments', { signal })
    return response.data
  },
}
