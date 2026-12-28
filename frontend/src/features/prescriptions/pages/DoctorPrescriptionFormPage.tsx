import { zodResolver } from '@hookform/resolvers/zod'
import { FilePlus2, Plus, Send } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import type { FieldPath } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { notifications } from '../../../components/common/notifications'
import { PageHeader } from '../../../components/common/PageHeader'
import { Button, Card, EmptyState, ErrorState, Input, Modal, Select, Textarea } from '../../../components/ui'
import { formatAppointmentDate } from '../../../utils/formatDate'
import {
  fetchDoctorAppointments,
  selectDoctorAppointments,
} from '../../doctor/doctorSlice'
import {
  clearPrescriptionSubmission,
  createDoctorPrescription,
  selectPrescriptionSubmission,
} from '../prescriptionSlice'
import { MedicineForm } from '../components/MedicineForm'
import { PrescriptionSummary } from '../components/PrescriptionSummary'
import {
  prescriptionFormSchema,
  type PrescriptionFormInput,
} from '../types/prescriptionSchemas'
import type {
  CreateDoctorPrescriptionRequest,
  PrescriptionApiError,
} from '../types/prescriptionTypes'

function isValidId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function getInitialAppointmentId(search: string): string {
  const value = new URLSearchParams(search).get('appointmentId')
  if (!value || !/^[1-9]\d*$/.test(value)) return ''
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) ? value : ''
}

function isPrescriptionApiError(value: unknown): value is PrescriptionApiError {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('message' in value) ||
    typeof value.message !== 'string'
  ) {
    return false
  }
  if (!('fieldErrors' in value)) return true
  const { fieldErrors } = value
  return (
    fieldErrors === null ||
    (typeof fieldErrors === 'object' &&
      fieldErrors !== null &&
      !Array.isArray(fieldErrors) &&
      Object.values(fieldErrors).every(
        (fieldError) => typeof fieldError === 'string',
      ))
  )
}

export function DoctorPrescriptionFormPage() {
  const dispatch = useAppDispatch()
  const location = useLocation()
  const navigate = useNavigate()
  const appointments = useAppSelector((state) =>
    selectDoctorAppointments(state),
  )
  const submission = useAppSelector(selectPrescriptionSubmission)
  const [reviewRequest, setReviewRequest] =
    useState<CreateDoctorPrescriptionRequest | null>(null)
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    reset,
    formState: { errors },
  } = useForm<
    PrescriptionFormInput,
    unknown,
    CreateDoctorPrescriptionRequest
  >({
    resolver: zodResolver(prescriptionFormSchema),
    defaultValues: {
      appointmentId: getInitialAppointmentId(location.search),
      diagnosis: '',
      notes: '',
      items: [],
    },
    mode: 'onTouched',
  })
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  })
  const appointmentId = useWatch({ control, name: 'appointmentId' })

  useEffect(() => {
    dispatch(clearPrescriptionSubmission())
  }, [dispatch])

  useEffect(() => {
    if (appointments.status === 'idle') {
      void dispatch(fetchDoctorAppointments(undefined))
    }
  }, [appointments.status, dispatch])

  const validAppointments = useMemo(
    () => appointments.items.filter((appointment) => isValidId(appointment.id)),
    [appointments.items],
  )
  const selectedAppointment = useMemo(
    () =>
      validAppointments.find(
        (appointment) => appointment.id === Number(appointmentId),
      ) ?? null,
    [appointmentId, validAppointments],
  )

  useEffect(() => {
    if (
      appointments.status === 'succeeded' &&
      appointmentId &&
      selectedAppointment === null
    ) {
      setValue('appointmentId', '', { shouldValidate: false })
    }
  }, [
    appointmentId,
    appointments.status,
    selectedAppointment,
    setValue,
  ])

  const handleReview = handleSubmit((request) => {
    clearErrors('root.server')
    if (
      !validAppointments.some(
        (appointment) => appointment.id === request.appointmentId,
      )
    ) {
      setError('appointmentId', {
        type: 'validate',
        message: 'Select an appointment returned by the hospital.',
      })
      return
    }
    setReviewRequest(request)
  })

  function applyBackendFieldErrors(
    fieldErrors: Record<string, string> | null | undefined,
  ): string[] {
    const unassignedErrors: string[] = []
    if (!fieldErrors) return unassignedErrors

    for (const [path, message] of Object.entries(fieldErrors)) {
      if (
        path === 'appointmentId' ||
        path === 'diagnosis' ||
        path === 'notes'
      ) {
        setError(path, { type: 'server', message })
        continue
      }
      const match =
        /^items\[(\d+)\]\.(medicineName|dosage|frequency|durationDays)$/.exec(
          path,
        )
      if (!match) {
        unassignedErrors.push(message)
        continue
      }
      const index = Number(match[1])
      const field = match[2]
      if (index >= fields.length) {
        unassignedErrors.push(message)
        continue
      }
      const fieldPath =
        `items.${index}.${field}` as FieldPath<PrescriptionFormInput>
      setError(fieldPath, { type: 'server', message })
    }
    return unassignedErrors
  }

  async function submitPrescription() {
    if (!reviewRequest || !selectedAppointment) return
    clearErrors('root.server')
    try {
      await dispatch(createDoctorPrescription(reviewRequest)).unwrap()
      notifications.success('Prescription submitted successfully.')
      reset({
        appointmentId: '',
        diagnosis: '',
        notes: '',
        items: [],
      })
      setReviewRequest(null)
      navigate('/doctor/prescriptions', { replace: true })
    } catch (error: unknown) {
      const requestError = isPrescriptionApiError(error) ? error : null
      const unassignedErrors = applyBackendFieldErrors(
        requestError?.fieldErrors,
      )
      if (unassignedErrors.length > 0) {
        setError('root.server', {
          type: 'server',
          message: unassignedErrors.join(' '),
        })
      } else if (requestError) {
        setError('root.server', {
          type: 'server',
          message: requestError.message,
        })
      } else {
        setError('root.server', {
          type: 'server',
          message: 'Unable to submit the prescription.',
        })
      }
      setReviewRequest(null)
    }
  }

  return (
    <div className="grid min-w-0 gap-7">
      <PageHeader
        action={
          <Link
            className="inline-flex min-h-10 items-center rounded-xl px-3 text-sm font-semibold text-brand-800 hover:bg-brand-50"
            to="/doctor/prescriptions"
          >
            Back to prescriptions
          </Link>
        }
        description="Enter the information provided for the selected appointment."
        eyebrow="DOCTOR PORTAL"
        icon={FilePlus2}
        title="Write prescription"
      />

      {appointments.status === 'failed' ? (
        <ErrorState
          description={
            appointments.error?.message ??
            'Unable to load appointments returned by the hospital.'
          }
          onRetry={() => void dispatch(fetchDoctorAppointments(undefined))}
          title="Appointments could not be loaded"
        />
      ) : null}

      <form className="grid min-w-0 gap-5" noValidate onSubmit={handleReview}>
        {errors.root?.server?.message ? (
          <p
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            role="alert"
          >
            {errors.root.server.message}
          </p>
        ) : null}
        {submission.error &&
        submission.status === 'failed' &&
        !errors.root?.server ? (
          <p
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            role="alert"
          >
            {submission.error.message}
          </p>
        ) : null}

        <Card title="Appointment">
          <div className="grid min-w-0 gap-4">
            <Select
              disabled={
                appointments.status === 'loading' ||
                appointments.status === 'idle' ||
                appointments.status === 'failed'
              }
              error={errors.appointmentId?.message}
              id="prescription-appointment"
              label="Select appointment"
              {...register('appointmentId')}
            >
              <option value="">
                {appointments.status === 'loading' ||
                appointments.status === 'idle'
                  ? 'Loading appointments…'
                  : 'Select an appointment'}
              </option>
              {validAppointments.map((appointment) => (
                <option key={appointment.id} value={appointment.id}>
                  #{appointment.id} · {appointment.patientName} ·{' '}
                  {formatAppointmentDate(appointment.appointmentDate)} ·{' '}
                  {appointment.startTime}–{appointment.endTime}
                </option>
              ))}
            </Select>
            {selectedAppointment ? (
              <div className="rounded-xl border border-brand-100 bg-brand-50 p-4 text-sm text-brand-900">
                <p className="font-semibold">
                  {selectedAppointment.patientName}
                </p>
                <p className="mt-1">
                  Appointment #{selectedAppointment.id} ·{' '}
                  {selectedAppointment.departmentName} ·{' '}
                  {selectedAppointment.status.replaceAll('_', ' ')}
                </p>
              </div>
            ) : null}
            {appointments.status === 'succeeded' &&
            validAppointments.length === 0 ? (
              <p className="text-sm text-slate-600">
                No returned appointment has a valid ID for prescription
                submission.
              </p>
            ) : null}
          </div>
        </Card>

        <Card title="Diagnosis and notes">
          <div className="grid min-w-0 gap-4">
            <Input
              error={errors.diagnosis?.message}
              id="prescription-diagnosis"
              label="Diagnosis"
              placeholder="Enter diagnosis"
              {...register('diagnosis')}
            />
            <Textarea
              error={errors.notes?.message}
              id="prescription-notes"
              label="Doctor notes"
              placeholder="Enter notes and instructions"
              {...register('notes')}
            />
          </div>
        </Card>

        <section className="grid min-w-0 gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-navy-950">Medicines</h2>
              <p className="mt-1 text-sm text-slate-600">
                Add the medicine details for this prescription.
              </p>
            </div>
            <Button
              onClick={() =>
                append({
                  medicineName: '',
                  dosage: '',
                  frequency: '',
                  durationDays: '',
                })
              }
              type="button"
              variant="secondary"
            >
              <Plus aria-hidden="true" className="size-4" />
              Add medicine
            </Button>
          </div>
          {fields.length > 0 ? (
            fields.map((field, index) => (
              <MedicineForm
                errors={errors.items?.[index]}
                index={index}
                key={field.id}
                onRemove={() => remove(index)}
                register={register}
              />
            ))
          ) : (
            <EmptyState
              description="Add at least one medicine before reviewing the prescription."
              title="No medicines added"
            />
          )}
          {(errors.items?.root?.message ?? errors.items?.message) ? (
            <p className="text-sm text-red-700" role="alert">
              {errors.items?.root?.message ?? errors.items?.message}
            </p>
          ) : null}
        </section>

        <div className="flex flex-wrap justify-end gap-3">
          <Link
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
            to="/doctor/prescriptions"
          >
            Cancel
          </Link>
          <Button
            disabled={
              submission.status === 'loading' ||
              appointments.status !== 'succeeded' ||
              validAppointments.length === 0
            }
            type="submit"
          >
            <Send aria-hidden="true" className="size-4" />
            Review prescription
          </Button>
        </div>
      </form>

      <Modal
        onClose={() => setReviewRequest(null)}
        open={reviewRequest !== null && selectedAppointment !== null}
        title="Review prescription"
      >
        {reviewRequest && selectedAppointment ? (
          <>
            <div className="max-h-[65vh] overflow-y-auto pr-1">
              <PrescriptionSummary
                appointment={selectedAppointment}
                request={reviewRequest}
              />
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Button
                disabled={submission.status === 'loading'}
                onClick={() => setReviewRequest(null)}
                variant="secondary"
              >
                Continue editing
              </Button>
              <Button
                disabled={submission.status === 'loading'}
                onClick={() => void submitPrescription()}
              >
                {submission.status === 'loading'
                  ? 'Submitting…'
                  : 'Confirm and submit'}
              </Button>
            </div>
          </>
        ) : null}
      </Modal>
    </div>
  )
}
