import { CheckCircle2, ReceiptText } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '../../../components/ui'
import { formatCurrency } from '../../../utils/formatCurrency'
import type { PaymentResponse } from '../types/paymentTypes'

export function PaymentSuccess({ payment }: { payment: PaymentResponse }) {
  return (
    <Card className="mx-auto max-w-xl text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-700">
        <CheckCircle2 aria-hidden="true" className="size-7" />
      </span>
      <h2 className="mt-4 text-xl font-semibold text-navy-950">
        Payment confirmed
      </h2>
      <p className="mt-2 text-sm text-slate-600">
        The hospital confirmed payment for appointment #{payment.appointmentId}.
      </p>
      <dl className="mt-6 grid gap-3 rounded-xl bg-slate-50 p-4 text-left text-sm sm:grid-cols-2">
        <div>
          <dt className="text-slate-500">Transaction reference</dt>
          <dd className="mt-1 flex items-center gap-1.5 font-medium text-slate-800">
            <ReceiptText aria-hidden="true" className="size-4" />
            {payment.transactionRef}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Amount paid</dt>
          <dd className="mt-1 font-semibold text-slate-900">
            {formatCurrency(payment.amountPaid)}
          </dd>
        </div>
      </dl>
      <Link
        className="mt-6 inline-flex min-h-10 items-center rounded-xl bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800"
        to={`/patient/appointments/${payment.appointmentId}`}
      >
        View appointment
      </Link>
    </Card>
  )
}
