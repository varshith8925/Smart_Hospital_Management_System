import { useEffect, useState } from 'react'
import { CreditCard, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../../components/common/PageHeader'
import { Badge, Button, Card, EmptyState, ErrorState, Skeleton } from '../../../components/ui'
import { formatAppointmentDate } from '../../../utils/formatDate'
import { formatCurrency } from '../../../utils/formatCurrency'
import { paymentsApi } from '../paymentsApi'
import type { PaymentHistory } from '../paymentsTypes'

export function PaymentsPage() {
  const [items, setItems] = useState<PaymentHistory[]>([])
  const [status, setStatus] = useState<'idle' | 'loading' | 'failed' | 'succeeded'>('loading')
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    void paymentsApi.getPaymentHistory(controller.signal)
      .then((value) => {
        setItems(value)
        setStatus('succeeded')
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return
        setError(requestError instanceof Error ? requestError.message : 'Unable to load payments.')
        setStatus('failed')
      })
    return () => controller.abort()
  }, [reload])

  return (
    <div className="grid gap-7">
      <PageHeader
        action={
          <Button variant="secondary" iconOnly aria-label="Refresh payments" onClick={() => setReload((value) => value + 1)}>
            <RefreshCw aria-hidden="true" className={`size-4 ${status === 'loading' ? 'animate-spin' : ''}`} />
          </Button>
        }
        description="Review payment and transaction status for your appointments."
        eyebrow="PATIENT PORTAL"
        icon={CreditCard}
        title="Payments"
      />
      {status === 'loading' ? (
        <Skeleton className="h-48 rounded-card" />
      ) : status === 'failed' ? (
        <ErrorState title="Payments could not be loaded" description={error} onRetry={() => setReload((value) => value + 1)} />
      ) : items.length === 0 ? (
        <EmptyState title="No payments yet" description="Booking an appointment creates a payment record here." />
      ) : (
        <div className="grid gap-4">
          {items.map((item) => (
            <Card key={item.appointmentId} title={`Appointment #${item.appointmentId}`}>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-xs text-slate-500">Visit</p>
                  <p className="mt-1 font-medium text-slate-800">{formatAppointmentDate(item.appointmentDate)} · {item.startTime}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Doctor</p>
                  <p className="mt-1 font-medium text-slate-800">{item.doctorName}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Amount</p>
                  <p className="mt-1 font-medium text-slate-800">{formatCurrency(item.amount)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Status</p>
                  <Badge tone={item.paymentStatus === 'PAID' ? 'success' : 'warning'}>{item.paymentStatus}</Badge>
                </div>
              </div>
              {item.transactionRef ? (
                <p className="mt-4 text-sm text-slate-500">Transaction: <span className="font-medium text-slate-800">{item.transactionRef}</span></p>
              ) : null}
              {item.paymentStatus !== 'PAID' ? (
                <Link className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-brand-700 px-4 text-sm font-semibold text-white" to={`/patient/appointments/${item.appointmentId}/payment`}>
                  Complete payment
                </Link>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
