import { ConfirmationDialog } from '../../../components/ui'
import { formatAppointmentDate } from '../../../utils/formatDate'
import type { Appointment } from '../types/appointmentTypes'

export function CancelAppointmentDialog({
  appointment,
  isSubmitting,
  onConfirm,
  onCancel,
}: {
  appointment: Appointment | null
  isSubmitting: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <ConfirmationDialog
      confirmDisabled={isSubmitting}
      confirmLabel={isSubmitting ? 'Cancelling…' : 'Confirm cancellation'}
      description={
        appointment
          ? `Cancel appointment #${appointment.id} with ${appointment.doctorName} on ${formatAppointmentDate(appointment.appointmentDate)}? The hospital will confirm whether cancellation is accepted. No refund is assumed by this action.`
          : ''
      }
      onCancel={onCancel}
      onConfirm={onConfirm}
      open={appointment !== null}
      title="Cancel appointment?"
    />
  )
}
