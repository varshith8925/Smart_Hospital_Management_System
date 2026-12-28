import { useEffect, useMemo, useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarClock, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { useForm, useWatch } from 'react-hook-form'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { ApiClientError } from '../../../api/axiosInstance'
import { PageHeader } from '../../../components/common/PageHeader'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Select,
  Skeleton,
} from '../../../components/ui'
import { SlotSelector } from '../../patient/components/SlotSelector'
import type {
  DoctorAvailability,
  DoctorSlot,
} from '../../patient/types/availabilityTypes'
import { getLocalDateString } from '../../../utils/localDate'
import {
  clearAdminRescheduleError,
  fetchAdminDoctors,
  rescheduleAdminAppointment,
  selectAdminDoctors,
  selectAdminState,
} from '../adminSlice'
import {
  rescheduleFormSchema,
  type RescheduleFormInput,
} from '../schemas/adminSchemas'
import type {
  AdminApiError,
  RescheduleAppointmentSubmission,
} from '../types/adminTypes'
import { adminAppointmentApi } from '../api/adminAppointmentApi'
import type { Appointment } from '../../../types'
import { formatAppointmentDate } from '../../../utils/formatDate'

type AvailabilityState =
  | { key: string; status: 'loading'; data: null; error: null }
  | { key: string; status: 'succeeded'; data: DoctorAvailability; error: null }
  | { key: string; status: 'failed'; data: null; error: string }
  | { key: null; status: 'idle'; data: null; error: null }

const idleAvailability: AvailabilityState = {
  key: null,
  status: 'idle',
  data: null,
  error: null,
}

function isAdminApiError(value: unknown): value is AdminApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  )
}

function getAvailabilityError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.data?.message ?? error.message
  }
  if (error instanceof Error) return error.message
  return 'Unable to load availability. Please try again.'
}

function isValidDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

export function AdminAppointmentReschedulePage() {
  const dispatch = useAppDispatch()
  const doctors = useAppSelector(selectAdminDoctors)
  const { isReschedulingAppointment, rescheduleError } =
    useAppSelector(selectAdminState)
  const activeDoctors = useMemo(
    () => doctors.items.filter((doctor) => doctor.active),
    [doctors.items],
  )
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [appointmentsStatus, setAppointmentsStatus] =
    useState<'idle' | 'loading' | 'succeeded' | 'failed'>('loading')
  const [appointmentsError, setAppointmentsError] = useState('')
  const [appointmentsReload, setAppointmentsReload] = useState(0)
  const requestId = useRef(0)
  const availabilityController = useRef<AbortController | null>(null)
  const [availability, setAvailability] =
    useState<AvailabilityState>(idleAvailability)
  const [reviewRequest, setReviewRequest] =
    useState<AdminApiError | null>(null)
  const [reviewSubmission, setReviewSubmission] =
    useState<RescheduleAppointmentSubmission | null>(null)
  const {
    clearErrors,
    control,
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    reset,
    setError,
    setValue,
  } = useForm<
    RescheduleFormInput,
    unknown,
    RescheduleAppointmentSubmission
  >({
    resolver: zodResolver(rescheduleFormSchema),
    mode: 'onTouched',
    defaultValues: {
      appointmentId: '',
      newDoctorId: '',
      newDate: '',
      newStartTime: '',
    },
  })
  const selectedDoctorValue =
    useWatch({ control, name: 'newDoctorId' }) ?? ''
  const selectedDate = useWatch({ control, name: 'newDate' }) ?? ''
  const selectedTime = useWatch({ control, name: 'newStartTime' }) ?? ''
  const selectedDoctorId = Number(selectedDoctorValue)
  const availabilityKey =
    Number.isSafeInteger(selectedDoctorId) &&
    selectedDoctorId > 0 &&
    selectedDate
      ? `${selectedDoctorId}:${selectedDate}`
      : null
  const currentAvailability =
    availabilityKey !== null &&
    availability.key === availabilityKey &&
    activeDoctors.some((doctor) => doctor.doctorId === selectedDoctorId)
      ? availability
      : idleAvailability

  useEffect(() => {
    if (doctors.status === 'idle') {
      void dispatch(fetchAdminDoctors(undefined))
    }
  }, [dispatch, doctors.status])

  useEffect(() => {
    const controller = new AbortController()
    void adminAppointmentApi
      .getAppointments(undefined, undefined, controller.signal)
      .then((items) => {
        setAppointments(items)
        setAppointmentsStatus('succeeded')
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setAppointmentsError(
          error instanceof Error
            ? error.message
            : 'Unable to load appointments.',
        )
        setAppointmentsStatus('failed')
      })
    return () => controller.abort()
  }, [appointmentsReload])

  useEffect(() => () => availabilityController.current?.abort(), [])

  function cancelAvailability() {
    requestId.current += 1
    availabilityController.current?.abort()
    availabilityController.current = null
    setAvailability(idleAvailability)
  }

  function loadAvailability(doctorId: number, date: string) {
    const doctor = activeDoctors.find(
      (item) => item.doctorId === doctorId,
    )
    if (
      !doctor ||
      !isValidDate(date) ||
      date < getLocalDateString()
    ) {
      cancelAvailability()
      return
    }

    availabilityController.current?.abort()
    const controller = new AbortController()
    const currentRequestId = ++requestId.current
    availabilityController.current = controller
    const key = `${doctorId}:${date}`
    setAvailability({
      key,
      status: 'loading',
      data: null,
      error: null,
    })

    void adminAppointmentApi
      .getDoctorSlots(doctor.doctorId, date, controller.signal)
      .then((data) => {
        if (controller.signal.aborted || currentRequestId !== requestId.current) {
          return
        }
        if (data.doctorId !== doctor.doctorId || data.date !== date) {
          throw new Error(
            'The availability response did not match the requested doctor and date.',
          )
        }
        setAvailability({
          key,
          status: 'succeeded',
          data,
          error: null,
        })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || currentRequestId !== requestId.current) {
          return
        }
        setAvailability({
          key,
          status: 'failed',
          data: null,
          error: getAvailabilityError(error),
        })
      })

  }

  function handleAvailabilityCriteriaChange(doctorId: number, date: string) {
    clearErrors('newStartTime')
    setValue('newStartTime', '', { shouldValidate: false })
    setReviewSubmission(null)
    setReviewRequest(null)
    dispatch(clearAdminRescheduleError())
    loadAvailability(doctorId, date)
  }

  const doctorRegistration = register('newDoctorId')
  const dateRegistration = register('newDate')

  const selectedDoctor = activeDoctors.find(
    (doctor) => doctor.doctorId === selectedDoctorId,
  )
  const selectedSlot =
    currentAvailability.status === 'succeeded'
      ? currentAvailability.data.slots.find(
          (slot) => slot.startTime === selectedTime && slot.available,
        )
      : undefined
  const displayedSlots =
    currentAvailability.status === 'succeeded' &&
    currentAvailability.data.onLeave
      ? currentAvailability.data.slots.map((slot) => ({
          ...slot,
          available: false,
        }))
      : currentAvailability.status === 'succeeded'
        ? currentAvailability.data.slots
        : []

  function reviewReschedule(submission: RescheduleAppointmentSubmission) {
    const isSlotAvailable =
      currentAvailability.status === 'succeeded' &&
      !currentAvailability.data.onLeave &&
      currentAvailability.data.slots.some(
        (slot) =>
          slot.startTime === submission.request.newStartTime && slot.available,
      )
    if (!isSlotAvailable) {
      setError('newStartTime', {
        message: 'Select a time the availability API has confirmed.',
        type: 'validate',
      })
      return
    }
    setReviewRequest(null)
    setReviewSubmission(submission)
  }

  async function confirmReschedule() {
    if (!reviewSubmission) return
    try {
      await dispatch(rescheduleAdminAppointment(reviewSubmission)).unwrap()
      toast.success('Appointment rescheduled.')
      setReviewSubmission(null)
      setReviewRequest(null)
      reset()
      setAvailability(idleAvailability)
    } catch (error) {
      if (isAdminApiError(error)) setReviewRequest(error)
      else toast.error('The appointment could not be rescheduled. Please try again.')
    }
  }

  function refreshAvailability() {
    if (selectedDoctor && selectedDate) {
      handleAvailabilityCriteriaChange(selectedDoctor.doctorId, selectedDate)
    }
  }

  return (
    <div className="grid min-w-0 gap-7">
      <PageHeader
        description="Move an appointment to a doctor and time confirmed as available by the hospital API."
        eyebrow="SUPER ADMIN PORTAL"
        icon={CalendarClock}
        title="Appointment rescheduling"
      />

      <Card
        title="Existing appointments"
        description="Select an appointment ID from the hospital records before choosing a new slot."
      >
        {appointmentsStatus === 'loading' ? (
          <Skeleton className="h-32 rounded-xl" />
        ) : appointmentsStatus === 'failed' ? (
          <ErrorState
            title="Appointments could not be loaded"
            description={appointmentsError}
            onRetry={() => setAppointmentsReload((value) => value + 1)}
          />
        ) : appointments.length === 0 ? (
          <EmptyState
            title="No appointments found"
            description="Appointment records will appear here when they are available."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {appointments
              .filter((appointment) =>
                !['CANCELLED', 'COMPLETED'].includes(appointment.status),
              )
              .map((appointment) => (
                <button
                  key={appointment.id}
                  type="button"
                  onClick={() => setValue('appointmentId', String(appointment.id), { shouldValidate: true })}
                  className="grid gap-2 rounded-xl border border-slate-200 p-4 text-left hover:border-brand-300 hover:bg-brand-50/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-navy-950">#{appointment.id} · {appointment.patientName}</span>
                    <Badge tone={appointment.status === 'RESCHEDULED' ? 'info' : 'success'}>{appointment.status}</Badge>
                  </div>
                  <span className="text-sm text-slate-600">
                    {appointment.doctorName} · {formatAppointmentDate(appointment.appointmentDate)} · {appointment.startTime}
                  </span>
                </button>
              ))}
          </div>
        )}
      </Card>

      <form
        className="grid min-w-0 gap-5"
        noValidate
        onSubmit={handleSubmit(reviewReschedule)}
      >
        <Card
          description="Availability is fetched for the selected active doctor and date."
          title="New appointment time"
        >
          {doctors.status === 'loading' || doctors.status === 'idle' ? (
            <div
              aria-label="Loading doctors"
              className="grid gap-4 sm:grid-cols-2"
              role="status"
            >
              <Skeleton className="h-14 rounded-xl" />
              <Skeleton className="h-14 rounded-xl" />
            </div>
          ) : doctors.status === 'failed' ? (
            <ErrorState
              description={doctors.error?.message ?? 'Unable to load doctors.'}
              onRetry={() => void dispatch(fetchAdminDoctors(true))}
              title="Doctors could not be loaded"
            />
          ) : activeDoctors.length === 0 ? (
            <EmptyState
              description="No active doctors were returned by the doctor listing API."
              title="No active doctors"
            />
          ) : (
            <div className="grid min-w-0 gap-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Input
                  error={errors.appointmentId?.message}
                  id="reschedule-appointment-id"
                  label="Appointment ID"
                  min="1"
                  step="1"
                  type="number"
                  {...register('appointmentId')}
                />
                <Select
                  error={errors.newDoctorId?.message}
                  id="reschedule-doctor"
                  label="New doctor"
                  {...doctorRegistration}
                  onChange={(event) => {
                    void doctorRegistration.onChange(event)
                    handleAvailabilityCriteriaChange(
                      Number(event.target.value),
                      selectedDate,
                    )
                  }}
                >
                  <option value="">Select an active doctor</option>
                  {activeDoctors.map((doctor) => (
                    <option key={doctor.doctorId} value={doctor.doctorId}>
                      {doctor.name} — {doctor.departmentName}
                    </option>
                  ))}
                </Select>
                <Input
                  error={errors.newDate?.message}
                  id="reschedule-date"
                  label="New appointment date"
                  min={getLocalDateString()}
                  type="date"
                  {...dateRegistration}
                  onChange={(event) => {
                    void dateRegistration.onChange(event)
                    handleAvailabilityCriteriaChange(
                      selectedDoctorId,
                      event.target.value,
                    )
                  }}
                />
              </div>

              <input type="hidden" {...register('newStartTime')} />

              <Card
                action={
                  <Button
                    aria-label="Refresh availability"
                    disabled={
                      !selectedDoctor ||
                      !selectedDate ||
                      currentAvailability.status === 'loading'
                    }
                    iconOnly
                    onClick={refreshAvailability}
                    variant="secondary"
                  >
                    <RefreshCw
                      aria-hidden="true"
                      className={`size-4 ${currentAvailability.status === 'loading' ? 'animate-spin' : ''}`}
                    />
                  </Button>
                }
                description={
                  selectedDoctor && selectedDate
                    ? `${selectedDoctor.name} · ${selectedDate}`
                    : 'Select an active doctor and a date to check availability.'
                }
                title="Availability"
              >
                {errors.newStartTime?.message ? (
                  <p className="mb-3 text-sm text-red-700" role="alert">
                    {errors.newStartTime.message}
                  </p>
                ) : null}
                {currentAvailability.status === 'loading' ? (
                  <div
                    aria-label="Loading availability"
                    className="grid grid-cols-2 gap-2 sm:grid-cols-3"
                    role="status"
                  >
                    {Array.from({ length: 6 }, (_, index) => (
                      <Skeleton className="h-16 rounded-xl" key={index} />
                    ))}
                  </div>
                ) : currentAvailability.status === 'failed' ? (
                  <ErrorState
                    description={currentAvailability.error}
                    onRetry={refreshAvailability}
                    title="Availability could not be loaded"
                  />
                ) : currentAvailability.status === 'succeeded' &&
                  currentAvailability.data.onLeave ? (
                  <EmptyState
                    description="The selected doctor is on leave for this date. Choose another date or doctor."
                    icon={<CalendarClock aria-hidden="true" className="size-5" />}
                    title="Doctor is on leave"
                  />
                ) : currentAvailability.status === 'succeeded' &&
                  currentAvailability.data.slots.length === 0 ? (
                  <EmptyState
                    description="No slots were returned for this doctor and date."
                    title="No availability"
                  />
                ) : currentAvailability.status === 'succeeded' ? (
                  <SlotSelector
                    onSelect={(slot: DoctorSlot) =>
                      setValue('newStartTime', slot.startTime, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    selectedSlot={
                      selectedSlot
                        ? `${selectedSlot.startTime}-${selectedSlot.endTime}`
                        : null
                    }
                    slots={displayedSlots}
                  />
                ) : (
                  <EmptyState
                    description="Availability will appear after choosing a doctor and date."
                    title="Check a date"
                  />
                )}
              </Card>
              {rescheduleError ? (
                <p
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                  role="alert"
                >
                  {rescheduleError.message}
                </p>
              ) : null}
              <div className="flex justify-end border-t border-slate-100 pt-5">
                <Button
                  disabled={
                    isSubmitting ||
                    isReschedulingAppointment ||
                    currentAvailability.status !== 'succeeded' ||
                    Boolean(currentAvailability.data.onLeave)
                  }
                  type="submit"
                >
                  Review reschedule
                </Button>
              </div>
            </div>
          )}
        </Card>
      </form>

      <Modal
        onClose={() => {
          if (!isReschedulingAppointment) setReviewSubmission(null)
        }}
        open={Boolean(reviewSubmission)}
        title="Review appointment reschedule"
      >
        {reviewSubmission ? (
          <dl className="grid gap-4 text-sm">
            <div>
              <dt className="text-slate-500">Appointment ID</dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {reviewSubmission.appointmentId}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">New doctor</dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {selectedDoctor?.name ?? reviewSubmission.request.newDoctorId}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">New appointment time</dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {reviewSubmission.request.newDate} at{' '}
                {reviewSubmission.request.newStartTime}
              </dd>
            </div>
          </dl>
        ) : null}
        <p className="mt-4 text-sm leading-6 text-slate-600">
          This change will be submitted to the backend. The appointment is not
          rescheduled until the API confirms success.
        </p>
        {reviewRequest ? (
          <p className="mt-3 text-sm text-red-700" role="alert">
            {reviewRequest.message}
          </p>
        ) : null}
        <div className="mt-6 flex justify-end gap-2">
          <Button
            disabled={isReschedulingAppointment}
            onClick={() => setReviewSubmission(null)}
            variant="secondary"
          >
            Cancel
          </Button>
          <Button
            disabled={isReschedulingAppointment}
            onClick={() => void confirmReschedule()}
          >
            {isReschedulingAppointment ? 'Rescheduling…' : 'Confirm reschedule'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
