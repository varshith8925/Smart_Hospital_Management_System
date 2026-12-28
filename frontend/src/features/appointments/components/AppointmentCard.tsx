import { CalendarDays, Clock3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, Card } from '../../../components/ui'
import { formatCurrency } from '../../../utils/formatCurrency'
import { formatAppointmentDate } from '../../../utils/formatDate'
import type { Appointment } from '../types/appointmentTypes'
import { AppointmentStatusBadge, PaymentStatusBadge } from './AppointmentBadges'

export function AppointmentCard({
  appointment,
  canceling,
  onCancel,
}: {
  appointment: Appointment
  canceling: boolean
  onCancel: () => void
}) {
  return (
    <Card className="min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words font-semibold text-navy-950">
            {appointment.doctorName}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {appointment.departmentName}
          </p>
        </div>
        <AppointmentStatusBadge status={appointment.status} />
      </div>
      <div className="mt-4 grid gap-2 text-sm text-slate-600">
        <p className="flex items-center gap-2">
          <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
          {formatAppointmentDate(appointment.appointmentDate)}
        </p>
        <p className="flex items-center gap-2">
          <Clock3 aria-hidden="true" className="size-4 shrink-0" />
          {appointment.startTime} – {appointment.endTime}
        </p>
        <p className="font-semibold text-slate-800">
          {formatCurrency(appointment.amount)}
        </p>
        <PaymentStatusBadge status={appointment.paymentStatus} />
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link
          className="inline-flex min-h-10 items-center rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline"
          to={`/patient/appointments/${appointment.id}`}
        >
          Details
        </Link>
        {appointment.paymentStatus === 'UNPAID' ? (
          <Link
            className="inline-flex min-h-10 items-center rounded-xl bg-brand-700 px-3 text-sm font-semibold text-white hover:bg-brand-800 focus-visible:outline"
            to={`/patient/appointments/${appointment.id}/payment`}
          >
            Pay
          </Link>
        ) : null}
        {appointment.status !== 'CANCELLED' ? (
          <Button
            disabled={canceling}
            onClick={onCancel}
            size="sm"
            variant="ghost"
          >
            Cancel appointment
          </Button>
        ) : null}
      </div>
    </Card>
  )
}
