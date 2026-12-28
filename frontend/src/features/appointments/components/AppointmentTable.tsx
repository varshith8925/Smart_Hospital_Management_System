import { Link } from 'react-router-dom'
import { Button, Table } from '../../../components/ui'
import { formatCurrency } from '../../../utils/formatCurrency'
import { formatAppointmentDate } from '../../../utils/formatDate'
import type { Appointment } from '../types/appointmentTypes'
import { AppointmentCard } from './AppointmentCard'
import { AppointmentStatusBadge, PaymentStatusBadge } from './AppointmentBadges'

export function AppointmentTable({
  appointments,
  cancelingId,
  onCancel,
}: {
  appointments: Appointment[]
  cancelingId: number | null
  onCancel: (appointment: Appointment) => void
}) {
  return (
    <>
      <div className="grid gap-3 md:hidden">
        {appointments.map((appointment) => (
          <AppointmentCard
            appointment={appointment}
            canceling={cancelingId === appointment.id}
            key={appointment.id}
            onCancel={() => onCancel(appointment)}
          />
        ))}
      </div>
      <div className="hidden overflow-hidden rounded-card border border-slate-200 bg-white shadow-card md:block">
        <Table
          headers={[
            'Doctor',
            'Date & time',
            'Department',
            'Amount',
            'Appointment',
            'Payment',
            'Actions',
          ]}
        >
          {appointments.map((appointment) => (
            <tr className="text-slate-700" key={appointment.id}>
              <td className="px-4 py-4">
                <Link
                  className="font-semibold text-brand-800 hover:underline"
                  to={`/patient/appointments/${appointment.id}`}
                >
                  {appointment.doctorName}
                </Link>
              </td>
              <td className="px-4 py-4">
                <span className="block">{formatAppointmentDate(appointment.appointmentDate)}</span>
                <span className="mt-1 block text-xs text-slate-500">
                  {appointment.startTime} – {appointment.endTime}
                </span>
              </td>
              <td className="px-4 py-4">{appointment.departmentName}</td>
              <td className="px-4 py-4">{formatCurrency(appointment.amount)}</td>
              <td className="px-4 py-4">
                <AppointmentStatusBadge status={appointment.status} />
              </td>
              <td className="px-4 py-4">
                <PaymentStatusBadge status={appointment.paymentStatus} />
              </td>
              <td className="px-4 py-4">
                <div className="flex items-center gap-1">
                  {appointment.paymentStatus === 'UNPAID' ? (
                    <Link
                      className="rounded-lg px-2 py-1 text-xs font-semibold text-brand-800 hover:bg-brand-50"
                      to={`/patient/appointments/${appointment.id}/payment`}
                    >
                      Pay
                    </Link>
                  ) : null}
                  {appointment.status !== 'CANCELLED' ? (
                    <Button
                      disabled={cancelingId === appointment.id}
                      onClick={() => onCancel(appointment)}
                      size="sm"
                      variant="ghost"
                    >
                      Cancel
                    </Button>
                  ) : null}
                </div>
              </td>
            </tr>
          ))}
        </Table>
      </div>
    </>
  )
}
