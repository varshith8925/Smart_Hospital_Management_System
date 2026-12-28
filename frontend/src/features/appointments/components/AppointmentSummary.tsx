import { CalendarDays, Clock3, CreditCard, Stethoscope } from 'lucide-react'
import { Card } from '../../../components/ui'
import { formatCurrency } from '../../../utils/formatCurrency'
import { formatAppointmentDate } from '../../../utils/formatDate'
import type { BookingSelection } from '../types/appointmentTypes'
import type { Doctor } from '../../patient/types/doctorTypes'

export function AppointmentSummary({
  doctor,
  selection,
}: {
  doctor: Doctor
  selection: BookingSelection
}) {
  return (
    <Card description="Review the selected doctor and appointment slot." title="Appointment summary">
      <dl className="grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="flex items-center gap-2 text-sm text-slate-500">
            <Stethoscope aria-hidden="true" className="size-4" />
            Doctor
          </dt>
          <dd className="mt-1 font-semibold text-navy-950">{doctor.name}</dd>
        </div>
        <div>
          <dt className="text-sm text-slate-500">Department</dt>
          <dd className="mt-1 font-medium text-slate-800">
            {doctor.departmentName}
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-2 text-sm text-slate-500">
            <CalendarDays aria-hidden="true" className="size-4" />
            Date
          </dt>
          <dd className="mt-1 font-medium text-slate-800">
            {formatAppointmentDate(selection.appointmentDate)}
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-2 text-sm text-slate-500">
            <Clock3 aria-hidden="true" className="size-4" />
            Time
          </dt>
          <dd className="mt-1 font-medium text-slate-800">
            {selection.startTime} – {selection.endTime}
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="flex items-center gap-2 text-sm text-slate-500">
            <CreditCard aria-hidden="true" className="size-4" />
            Consultation fee
          </dt>
          <dd className="mt-1 font-semibold text-navy-950">
            {formatCurrency(doctor.consultationFee)}
          </dd>
        </div>
      </dl>
    </Card>
  )
}
