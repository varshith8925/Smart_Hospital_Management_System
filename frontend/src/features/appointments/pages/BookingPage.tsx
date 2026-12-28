import { useEffect } from 'react'
import { ArrowLeft, CalendarCheck } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { PageHeader } from '../../../components/common/PageHeader'
import { EmptyState, ErrorState, Skeleton } from '../../../components/ui'
import { getLocalDateString } from '../../../utils/localDate'
import { fetchDoctors, selectDoctors } from '../../patient/patientSlice'
import { AppointmentBookingForm } from '../components/AppointmentBookingForm'
import { bookAppointment, clearBookingError, selectAppointmentState } from '../appointmentSlice'
import type { AppointmentApiError, BookingSelection } from '../types/appointmentTypes'

function isBookingSelection(value: unknown): value is BookingSelection {
  if (typeof value !== 'object' || value === null) return false
  if (
    !('doctorId' in value) ||
    !('appointmentDate' in value) ||
    !('startTime' in value) ||
    !('endTime' in value)
  ) {
    return false
  }
  return (
    typeof value.doctorId === 'number' &&
    Number.isSafeInteger(value.doctorId) &&
    value.doctorId > 0 &&
    typeof value.appointmentDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value.appointmentDate) &&
    value.appointmentDate >= getLocalDateString() &&
    typeof value.startTime === 'string' &&
    /^\d{2}:\d{2}$/.test(value.startTime) &&
    typeof value.endTime === 'string' &&
    /^\d{2}:\d{2}$/.test(value.endTime)
  )
}

function isApiError(value: unknown): value is AppointmentApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'status' in value &&
    value.status === 409
  )
}

export function BookingPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const selection = isBookingSelection(location.state) ? location.state : null
  const dispatch = useAppDispatch()
  const doctors = useAppSelector(selectDoctors)
  const appointmentState = useAppSelector(selectAppointmentState)

  useEffect(() => {
    dispatch(clearBookingError())
  }, [dispatch])

  useEffect(() => {
    if (
      selection &&
      (doctors.status === 'idle' ||
        (doctors.status === 'succeeded' &&
          doctors.requestedDepartmentId !== null))
    ) {
      void dispatch(fetchDoctors(undefined))
    }
  }, [dispatch, doctors.requestedDepartmentId, doctors.status, selection])

  if (!selection) {
    return (
      <div className="grid gap-7">
        <PageHeader
          description="Choose a doctor, date, and confirmed available slot before booking."
          eyebrow="PATIENT PORTAL"
          icon={CalendarCheck}
          title="Book an appointment"
        />
        <EmptyState
          description="Your selected slot is no longer available in this page context. Return to doctor availability and choose a slot."
          title="No appointment slot selected"
          action={
            <Link
              className="inline-flex min-h-10 items-center rounded-xl bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800"
              to="/patient/doctors"
            >
              Find a doctor
            </Link>
          }
        />
      </div>
    )
  }

  const doctor = doctors.items.find(
    (item) => item.doctorId === selection.doctorId,
  )

  async function confirmBooking(reason: string) {
    try {
      const appointment = await dispatch(
        bookAppointment({
          doctorId: selection.doctorId,
          appointmentDate: selection.appointmentDate,
          startTime: selection.startTime,
          reason,
        }),
      ).unwrap()
      navigate(`/patient/appointments/${appointment.id}/payment`)
    } catch (error: unknown) {
      if (isApiError(error)) {
        navigate(`/patient/doctors/${selection.doctorId}`, {
          replace: true,
          state: { availabilityDate: selection.appointmentDate },
        })
      }
    }
  }

  return (
    <div className="grid gap-7">
      <PageHeader
        action={
          <Link
            className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-brand-800 hover:bg-brand-50 focus-visible:outline"
            to={`/patient/doctors/${selection.doctorId}`}
            state={{ availabilityDate: selection.appointmentDate }}
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to availability
          </Link>
        }
        description="Review the confirmed slot and provide a reason for your visit."
        eyebrow="PATIENT PORTAL"
        icon={CalendarCheck}
        title="Confirm appointment"
      />
      {doctors.status === 'idle' || doctors.status === 'loading' ? (
        <Skeleton aria-label="Loading doctor details" className="h-72 rounded-card" />
      ) : doctors.status === 'failed' ? (
        <ErrorState
          description={doctors.error ?? 'Unable to load doctor details.'}
          onRetry={() => void dispatch(fetchDoctors(undefined))}
          title="Booking details could not be loaded"
        />
      ) : !doctor ? (
        <EmptyState
          description="The selected doctor is not present in the current hospital directory."
          title="Doctor information unavailable"
          action={
            <Link
              className="inline-flex min-h-10 items-center rounded-xl bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800"
              to="/patient/doctors"
            >
              Find a doctor
            </Link>
          }
        />
      ) : !doctor.active ? (
        <EmptyState
          description="This doctor is inactive and cannot accept a booking."
          title="Doctor unavailable"
        />
      ) : (
        <AppointmentBookingForm
          doctor={doctor}
          error={appointmentState.bookingError}
          isSubmitting={appointmentState.isBooking}
          onConfirm={confirmBooking}
          selection={selection}
        />
      )}
    </div>
  )
}
