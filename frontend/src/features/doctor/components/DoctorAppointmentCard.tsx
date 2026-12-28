import { CalendarDays, Clock3, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Select } from '../../../components/ui'
import { formatAppointmentDate } from '../../../utils/formatDate'
import { AppointmentStatus } from '../../../types'
import { AppointmentStatusBadge } from '../../appointments/components/AppointmentBadges'
import { getPatientIdIfAvailable } from '../doctorAppointmentUtils'
import type { DoctorAppointment } from '../types/doctorAppointmentTypes'

function statusLabel(status: AppointmentStatus): string {
  return status
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function DoctorAppointmentStatusControl({
  appointment,
  disabled,
  error,
  idSuffix,
  onRequestChange,
}: {
  appointment: DoctorAppointment
  disabled: boolean
  error: string | null
  idSuffix: string
  onRequestChange: (appointment: DoctorAppointment, status: AppointmentStatus) => void
}) {
  return (
    <Select
      error={error ?? undefined}
      id={`appointment-status-${idSuffix}-${appointment.id}`}
      label="Update status"
      onChange={(event) => {
        const nextStatus = Object.values(AppointmentStatus).find(
          (status) => status === event.target.value,
        )
        if (nextStatus) onRequestChange(appointment, nextStatus)
      }}
      value={appointment.status}
      disabled={disabled}
    >
      {Object.values(AppointmentStatus).map((status) => (
        <option key={status} value={status}>
          {statusLabel(status)}
        </option>
      ))}
    </Select>
  )
}

export function DoctorAppointmentCard({
  appointment,
  isUpdating,
  statusError,
  onRequestStatusChange,
}: {
  appointment: DoctorAppointment
  isUpdating: boolean
  statusError: string | null
  onRequestStatusChange: (
    appointment: DoctorAppointment,
    status: AppointmentStatus,
  ) => void
}) {
  const patientId = getPatientIdIfAvailable(appointment)

  return (
    <article className="min-w-0 rounded-card border border-slate-200 bg-white p-4 shadow-card sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-navy-950">
            {typeof appointment.patientName === 'string'
              ? appointment.patientName
              : 'Patient name unavailable'}
          </h3>
          {patientId !== null ? (
            <Link
              className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-brand-800 hover:underline"
              to={`/doctor/patients/${patientId}/history`}
            >
              <UserRound aria-hidden="true" className="size-4" />
              View patient history
            </Link>
          ) : (
            <p className="mt-1 text-sm text-slate-500">
              Patient history is unavailable for this appointment.
            </p>
          )}
        </div>
        <AppointmentStatusBadge status={appointment.status} />
      </div>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="flex items-center gap-1.5 text-slate-500">
            <CalendarDays aria-hidden="true" className="size-4" />
            Date
          </dt>
          <dd className="mt-1 font-medium text-slate-800">
            {formatAppointmentDate(appointment.appointmentDate)}
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5 text-slate-500">
            <Clock3 aria-hidden="true" className="size-4" />
            Time
          </dt>
          <dd className="mt-1 font-medium text-slate-800">
            {appointment.startTime} – {appointment.endTime}
          </dd>
        </div>
        {typeof appointment.reason === 'string' && appointment.reason ? (
          <div className="sm:col-span-2">
            <dt className="text-slate-500">Reason</dt>
            <dd className="mt-1 whitespace-pre-wrap text-slate-800">
              {appointment.reason}
            </dd>
          </div>
        ) : null}
      </dl>
      <div className="mt-4 border-t border-slate-100 pt-4">
        <DoctorAppointmentStatusControl
          appointment={appointment}
          disabled={isUpdating}
          error={statusError}
          idSuffix="mobile"
          onRequestChange={onRequestStatusChange}
        />
      </div>
    </article>
  )
}
