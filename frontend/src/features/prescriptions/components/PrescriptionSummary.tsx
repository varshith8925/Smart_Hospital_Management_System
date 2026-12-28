import { CalendarDays, UserRound } from 'lucide-react'
import { Card } from '../../../components/ui'
import { formatAppointmentDate } from '../../../utils/formatDate'
import type { DoctorAppointment } from '../../doctor/types/doctorAppointmentTypes'
import type { CreateDoctorPrescriptionRequest } from '../types/prescriptionTypes'
import { MedicineList } from './MedicineList'

export function PrescriptionSummary({
  appointment,
  request,
}: {
  appointment: DoctorAppointment
  request: CreateDoctorPrescriptionRequest
}) {
  return (
    <div className="grid min-w-0 gap-4">
      <Card title="Appointment">
        <dl className="grid min-w-0 gap-3 sm:grid-cols-2">
          <div className="flex min-w-0 items-start gap-2">
            <UserRound aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-700" />
            <div className="min-w-0">
              <dt className="text-xs text-slate-500">Patient</dt>
              <dd className="break-words text-sm font-medium text-slate-800">
                {appointment.patientName} · #{appointment.patientId}
              </dd>
            </div>
          </div>
          <div className="flex min-w-0 items-start gap-2">
            <CalendarDays aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-700" />
            <div className="min-w-0">
              <dt className="text-xs text-slate-500">Appointment</dt>
              <dd className="break-words text-sm font-medium text-slate-800">
                #{appointment.id} · {formatAppointmentDate(appointment.appointmentDate)} ·{' '}
                {appointment.startTime}–{appointment.endTime}
              </dd>
            </div>
          </div>
        </dl>
      </Card>
      <Card title="Diagnosis">
        <p className="break-words text-sm leading-6 text-slate-700">
          {request.diagnosis}
        </p>
      </Card>
      <Card title="Doctor notes">
        <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
          {request.notes || 'No notes provided.'}
        </p>
      </Card>
      <Card title={`Medicines (${request.items.length})`}>
        <MedicineList items={request.items} />
      </Card>
    </div>
  )
}
