import { AppointmentStatus, PaymentStatus } from '../../../types'
import { Badge } from '../../../components/ui'

const appointmentTone: Record<
  AppointmentStatus,
  'warning' | 'success' | 'error' | 'info'
> = {
  [AppointmentStatus.PENDING_PAYMENT]: 'warning',
  [AppointmentStatus.CONFIRMED]: 'success',
  [AppointmentStatus.COMPLETED]: 'success',
  [AppointmentStatus.CANCELLED]: 'error',
  [AppointmentStatus.RESCHEDULED]: 'info',
}

const paymentTone: Record<PaymentStatus, 'warning' | 'success' | 'error'> = {
  [PaymentStatus.UNPAID]: 'warning',
  [PaymentStatus.PAID]: 'success',
  [PaymentStatus.REFUNDED]: 'error',
}

function formatStatus(value: string): string {
  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function AppointmentStatusBadge({
  status,
}: {
  status: AppointmentStatus
}) {
  return <Badge tone={appointmentTone[status]}>{formatStatus(status)}</Badge>
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <Badge tone={paymentTone[status]}>{formatStatus(status)}</Badge>
}
