import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { Button, Textarea } from '../../../components/ui'
import type { AppointmentApiError, BookingSelection } from '../types/appointmentTypes'
import type { Doctor } from '../../patient/types/doctorTypes'
import { AppointmentSummary } from './AppointmentSummary'

const bookingReasonSchema = z.object({
  reason: z.string().trim().min(1, 'Enter a reason for your appointment.'),
})

type BookingReasonValues = z.infer<typeof bookingReasonSchema>

interface AppointmentBookingFormProps {
  doctor: Doctor
  selection: BookingSelection
  isSubmitting: boolean
  error: AppointmentApiError | null
  onConfirm: (reason: string) => void
}

export function AppointmentBookingForm({
  doctor,
  selection,
  isSubmitting,
  error,
  onConfirm,
}: AppointmentBookingFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<BookingReasonValues>({
    resolver: zodResolver(bookingReasonSchema),
    defaultValues: { reason: '' },
  })
  const serverReasonError = error?.fieldErrors?.reason

  const submit = handleSubmit(({ reason }) => onConfirm(reason.trim()))

  return (
    <form className="grid gap-5" noValidate onSubmit={submit}>
      <AppointmentSummary doctor={doctor} selection={selection} />
      {error ? (
        <div
          aria-live="polite"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {error.message}
        </div>
      ) : null}
      <Textarea
        error={errors.reason?.message ?? serverReasonError}
        id="appointment-reason"
        label="Reason for appointment"
        placeholder="Briefly describe why you are booking this appointment"
        rows={4}
        {...register('reason')}
      />
      <p className="-mt-3 text-xs text-slate-500">
        Payment is not collected until the appointment is created.
      </p>
      <Button className="w-full sm:w-auto sm:justify-self-end" disabled={isSubmitting} type="submit">
        {isSubmitting ? 'Confirming appointment…' : 'Confirm and continue to payment'}
      </Button>
    </form>
  )
}
