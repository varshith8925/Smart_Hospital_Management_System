import { CreditCard, ShieldCheck } from 'lucide-react'
import { PaymentStatus } from '../../../types'
import { Button, Card, Radio } from '../../../components/ui'
import { formatCurrency } from '../../../utils/formatCurrency'
import { formatAppointmentDate } from '../../../utils/formatDate'
import type { Appointment } from '../types/appointmentTypes'
import type { PaymentMethod } from '../types/paymentTypes'
import { AppointmentStatusBadge, PaymentStatusBadge } from './AppointmentBadges'

const paymentMethods: { value: PaymentMethod; label: string }[] = [
  { value: 'UPI', label: 'UPI (simulated)' },
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK_TRANSFER', label: 'Bank transfer' },
  { value: 'OTHER', label: 'Other' },
]

export function PaymentCheckout({
  appointment,
  paymentMethod,
  isSubmitting,
  onPaymentMethodChange,
  onConfirm,
}: {
  appointment: Appointment
  paymentMethod: PaymentMethod
  isSubmitting: boolean
  onPaymentMethodChange: (method: PaymentMethod) => void
  onConfirm: () => void
}) {
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)]">
      <Card
        description={`Appointment #${appointment.id}`}
        title="Appointment payment"
      >
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">Doctor</dt>
            <dd className="mt-1 font-semibold text-navy-950">{appointment.doctorName}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Department</dt>
            <dd className="mt-1 font-medium text-slate-800">{appointment.departmentName}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Date</dt>
            <dd className="mt-1 font-medium text-slate-800">
              {formatAppointmentDate(appointment.appointmentDate)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Time</dt>
            <dd className="mt-1 font-medium text-slate-800">
              {appointment.startTime} – {appointment.endTime}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Appointment status</dt>
            <dd className="mt-1"><AppointmentStatusBadge status={appointment.status} /></dd>
          </div>
          <div>
            <dt className="text-slate-500">Payment status</dt>
            <dd className="mt-1"><PaymentStatusBadge status={appointment.paymentStatus} /></dd>
          </div>
          <div className="border-t border-slate-100 pt-4 sm:col-span-2">
            <dt className="text-slate-500">Consultation fee</dt>
            <dd className="mt-1 text-xl font-bold text-navy-950">
              {formatCurrency(appointment.amount)}
            </dd>
          </div>
        </dl>
      </Card>
      <Card
        description="This checkout is simulated by the hospital system."
        title="Choose payment method"
      >
        {appointment.paymentStatus === PaymentStatus.PAID ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            This appointment is already marked as paid by the hospital.
          </div>
        ) : (
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              onConfirm()
            }}
          >
            <fieldset className="grid gap-3">
              <legend className="mb-2 text-sm font-medium text-slate-700">
                Payment method
              </legend>
              {paymentMethods.map((method) => (
                <Radio
                  checked={paymentMethod === method.value}
                  className="size-4"
                  id={`payment-${method.value}`}
                  key={method.value}
                  label={method.label}
                  name="paymentMethod"
                  onChange={() => onPaymentMethodChange(method.value)}
                  value={method.value}
                />
              ))}
            </fieldset>
            <p className="flex gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs leading-5 text-blue-900">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              No card details, UPI PIN, or bank credentials are requested.
            </p>
            <Button className="w-full" disabled={isSubmitting} type="submit">
              <CreditCard aria-hidden="true" className="size-4" />
              {isSubmitting ? 'Processing…' : `Confirm simulated payment · ${formatCurrency(appointment.amount)}`}
            </Button>
          </form>
        )}
      </Card>
    </div>
  )
}
