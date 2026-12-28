import { Button, Modal } from '../../../components/ui'
import { AppointmentStatus } from '../../../types'
import type { DoctorAppointment } from '../types/doctorAppointmentTypes'

function statusLabel(status: AppointmentStatus): string {
  return status
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function AppointmentStatusDialog({
  appointment,
  nextStatus,
  error,
  isSubmitting,
  onConfirm,
  onClose,
}: {
  appointment: DoctorAppointment | null
  nextStatus: AppointmentStatus | null
  error: string | null
  isSubmitting: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Modal
      onClose={onClose}
      open={appointment !== null && nextStatus !== null}
      title="Update appointment status?"
    >
      {appointment && nextStatus ? (
        <>
          <p className="text-sm leading-6 text-slate-600">
            Update appointment #{appointment.id} for {appointment.patientName}{' '}
            from <strong>{statusLabel(appointment.status)}</strong> to{' '}
            <strong>{statusLabel(nextStatus)}</strong>. The hospital will
            validate whether this status change is allowed.
          </p>
          {error ? (
            <p className="mt-3 text-sm text-red-700" role="alert">
              {error}
            </p>
          ) : null}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button
              disabled={isSubmitting}
              onClick={onClose}
              variant="secondary"
            >
              Keep current status
            </Button>
            <Button disabled={isSubmitting} onClick={onConfirm}>
              {isSubmitting ? 'Updating…' : 'Confirm status update'}
            </Button>
          </div>
        </>
      ) : null}
    </Modal>
  )
}
