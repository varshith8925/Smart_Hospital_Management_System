import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button, Input, Textarea } from '../../../components/ui'
import { getLocalDateString } from '../../../utils/localDate'
import type { DoctorApiError } from '../doctorSlice'
import type { SubmitDoctorLeaveRequest } from '../types/doctorLeaveTypes'

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

const leaveRequestSchema = z
  .object({
    startDate: z
      .string()
      .refine(isRealDate, 'Enter a valid start date.')
      .refine(
        (value) => value >= getLocalDateString(),
        'Start date cannot be in the past.',
      ),
    endDate: z.string().refine(isRealDate, 'Enter a valid end date.'),
    reason: z.string().trim().min(1, 'Enter a reason for your leave.'),
  })
  .superRefine(({ startDate, endDate }, context) => {
    if (isRealDate(startDate) && isRealDate(endDate) && endDate < startDate) {
      context.addIssue({
        code: 'custom',
        message: 'End date cannot be before start date.',
        path: ['endDate'],
      })
    }
  })

type LeaveRequestValues = z.infer<typeof leaveRequestSchema>

export function LeaveRequestForm({
  error,
  isSubmitting,
  onSubmit,
}: {
  error: DoctorApiError | null
  isSubmitting: boolean
  onSubmit: (request: SubmitDoctorLeaveRequest) => Promise<boolean>
}) {
  const {
    handleSubmit,
    register,
    reset,
    formState: { errors },
  } = useForm<LeaveRequestValues>({
    resolver: zodResolver(leaveRequestSchema),
    defaultValues: { startDate: '', endDate: '', reason: '' },
  })

  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={handleSubmit(async (values) => {
        const submitted = await onSubmit({
          startDate: values.startDate,
          endDate: values.endDate,
          reason: values.reason.trim(),
        })
        if (submitted) reset()
      })}
    >
      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">
          {error.message}
        </div>
      ) : null}
      <Input
        error={errors.startDate?.message ?? error?.fieldErrors?.startDate ?? undefined}
        id="leave-start-date"
        label="Start date"
        min={getLocalDateString()}
        type="date"
        {...register('startDate')}
      />
      <Input
        error={errors.endDate?.message ?? error?.fieldErrors?.endDate ?? undefined}
        id="leave-end-date"
        label="End date"
        min={getLocalDateString()}
        type="date"
        {...register('endDate')}
      />
      <Textarea
        error={errors.reason?.message ?? error?.fieldErrors?.reason ?? undefined}
        id="leave-reason"
        label="Reason"
        placeholder="Briefly explain the leave request"
        rows={3}
        {...register('reason')}
      />
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          disabled={isSubmitting}
          onClick={() => reset()}
          type="button"
          variant="secondary"
        >
          Clear form
        </Button>
        <Button disabled={isSubmitting} type="submit">
          {isSubmitting ? 'Submitting request…' : 'Submit leave request'}
        </Button>
      </div>
    </form>
  )
}
