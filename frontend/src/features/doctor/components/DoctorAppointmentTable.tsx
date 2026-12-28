import { Link } from 'react-router-dom'
import { Table } from '../../../components/ui'
import { formatAppointmentDate } from '../../../utils/formatDate'
import { AppointmentStatus } from '../../../types'
import { AppointmentStatusBadge } from '../../appointments/components/AppointmentBadges'
import { getPatientIdIfAvailable } from '../doctorAppointmentUtils'
import type { DoctorApiError } from '../doctorSlice'
import type { DoctorAppointment } from '../types/doctorAppointmentTypes'
import { DoctorAppointmentCard, DoctorAppointmentStatusControl } from './DoctorAppointmentCard'

export function DoctorAppointmentTable({
  appointments,
  updatingIds,
  statusErrors,
  onRequestStatusChange,
}: {
  appointments: DoctorAppointment[]
  updatingIds: number[]
  statusErrors: Record<number, DoctorApiError>
  onRequestStatusChange: (
    appointment: DoctorAppointment,
    status: AppointmentStatus,
  ) => void
}) {
  return (
    <>
      <div className="grid gap-3 md:hidden">
        {appointments.map((appointment) => (
          <DoctorAppointmentCard
            appointment={appointment}
            isUpdating={updatingIds.includes(appointment.id)}
            key={appointment.id}
            onRequestStatusChange={onRequestStatusChange}
            statusError={statusErrors[appointment.id]?.message ?? null}
          />
        ))}
      </div>
      <div className="hidden overflow-x-auto rounded-card border border-slate-200 bg-white shadow-card md:block">
        <Table headers={['Patient', 'Date & time', 'Reason', 'Status', 'Update status']}>
          {appointments.map((appointment) => {
            const patientId = getPatientIdIfAvailable(appointment)
            return (
              <tr className="text-slate-700" key={appointment.id}>
                <td className="px-4 py-4">
                  {patientId !== null ? (
                    <Link
                      className="font-semibold text-brand-800 hover:underline"
                      to={`/doctor/patients/${patientId}/history`}
                    >
                      {typeof appointment.patientName === 'string'
                        ? appointment.patientName
                        : 'Patient name unavailable'}
                    </Link>
                  ) : (
                    <span className="font-semibold">
                      {typeof appointment.patientName === 'string'
                        ? appointment.patientName
                        : 'Patient name unavailable'}
                    </span>
                  )}
                </td>
                <td className="px-4 py-4">
                  <span className="block">
                    {formatAppointmentDate(appointment.appointmentDate)}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    {appointment.startTime} – {appointment.endTime}
                  </span>
                </td>
                <td className="max-w-xs whitespace-pre-wrap px-4 py-4">
                  {typeof appointment.reason === 'string'
                    ? appointment.reason
                    : null}
                </td>
                <td className="px-4 py-4">
                  <AppointmentStatusBadge status={appointment.status} />
                </td>
                <td className="min-w-56 px-4 py-4">
                  <DoctorAppointmentStatusControl
                    appointment={appointment}
                    disabled={updatingIds.includes(appointment.id)}
                    error={statusErrors[appointment.id]?.message ?? null}
                    idSuffix="table"
                    onRequestChange={onRequestStatusChange}
                  />
                </td>
              </tr>
            )
          })}
        </Table>
      </div>
    </>
  )
}
