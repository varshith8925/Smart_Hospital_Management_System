import { useEffect, useState } from 'react'
import { ArrowLeft, CalendarDays, Clock3 } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { PageHeader } from '../../../components/common/PageHeader'
import { notifications } from '../../../components/common/notifications'
import { EmptyState, ErrorState, Skeleton } from '../../../components/ui'
import { formatCurrency } from '../../../utils/formatCurrency'
import { formatAppointmentDate } from '../../../utils/formatDate'
import {
  cancelAppointment,
  clearCancellationError,
  fetchMyAppointments,
  selectAppointmentState,
} from '../appointmentSlice'
import { CancelAppointmentDialog } from '../components/CancelAppointmentDialog'
import { AppointmentStatusBadge, PaymentStatusBadge } from '../components/AppointmentBadges'
import type { Appointment } from '../types/appointmentTypes'

function parseAppointmentId(value: string | undefined): number | null {
  if (!value) return null
  const id = Number(value)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

export function AppointmentDetailsPage() {
  const { appointmentId: routeId } = useParams()
  const appointmentId = parseAppointmentId(routeId)
  const dispatch = useAppDispatch()
  const state = useAppSelector(selectAppointmentState)
  const [cancelOpen, setCancelOpen] = useState(false)

  useEffect(() => {
    if (
      appointmentId !== null &&
      (state.listStatus === 'idle' ||
        (state.listStatus === 'succeeded' && state.statusFilter !== null))
    ) {
      void dispatch(fetchMyAppointments(undefined))
    }
  }, [appointmentId, dispatch, state.listStatus, state.statusFilter])

  if (appointmentId === null) {
    return <Navigate replace to="/patient/appointments" />
  }

  const appointment: Appointment | undefined =
    state.appointments.find((item) => item.id === appointmentId) ??
    (state.selectedAppointment?.id === appointmentId
      ? state.selectedAppointment
      : undefined)

  async function confirmCancellation() {
    try {
      await dispatch(cancelAppointment(appointmentId)).unwrap()
      setCancelOpen(false)
      notifications.success('The hospital accepted the cancellation request.')
      try {
        await dispatch(fetchMyAppointments(undefined)).unwrap()
      } catch {
        notifications.info(
          'Cancellation was accepted, but appointment information could not be refreshed.',
        )
      }
    } catch {
      return
    }
  }

  return (
    <div className="grid gap-7">
      <PageHeader
        action={
          <Link
            className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-brand-800 hover:bg-brand-50"
            to="/patient/appointments"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            My appointments
          </Link>
        }
        description={`Appointment #${appointmentId}`}
        eyebrow="PATIENT PORTAL"
        title="Appointment details"
      />
      {state.cancellationError ? (
        <div
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {state.cancellationError.message}
        </div>
      ) : null}
      {!appointment &&
      (state.listStatus === 'idle' || state.listStatus === 'loading') ? (
        <Skeleton aria-label="Loading appointment details" className="h-72 rounded-card" />
      ) : !appointment && state.listStatus === 'failed' ? (
        <ErrorState
          description={state.listError?.message ?? 'Unable to load this appointment.'}
          onRetry={() => void dispatch(fetchMyAppointments(undefined))}
          title="Appointment details could not be loaded"
        />
      ) : appointment ? (
        <section className="rounded-card border border-slate-200 bg-white p-5 shadow-card sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-navy-950">
                {appointment.doctorName}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {appointment.departmentName}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <AppointmentStatusBadge status={appointment.status} />
              <PaymentStatusBadge status={appointment.paymentStatus} />
            </div>
          </div>
          <dl className="mt-6 grid gap-x-6 gap-y-5 border-t border-slate-100 pt-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-slate-500">Patient name</dt>
              <dd className="mt-1 font-medium text-slate-800">
                {appointment.patientName}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-slate-500">Appointment ID</dt>
              <dd className="mt-1 font-medium text-slate-800">#{appointment.id}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 text-sm text-slate-500">
                <CalendarDays aria-hidden="true" className="size-4" />
                Date
              </dt>
              <dd className="mt-1 font-medium text-slate-800">
                {formatAppointmentDate(appointment.appointmentDate)}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 text-sm text-slate-500">
                <Clock3 aria-hidden="true" className="size-4" />
                Time
              </dt>
              <dd className="mt-1 font-medium text-slate-800">
                {appointment.startTime} – {appointment.endTime}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-sm text-slate-500">Reason</dt>
              <dd className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-800">
                {appointment.reason}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-sm text-slate-500">Amount</dt>
              <dd className="mt-1 font-semibold text-navy-950">
                {formatCurrency(appointment.amount)}
              </dd>
            </div>
          </dl>
          <div className="mt-7 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
            {appointment.paymentStatus === 'UNPAID' ? (
              <Link
                className="inline-flex min-h-10 items-center rounded-xl bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800"
                to={`/patient/appointments/${appointment.id}/payment`}
              >
                Continue to payment
              </Link>
            ) : null}
            {appointment.status !== 'CANCELLED' ? (
              <button
                className="inline-flex min-h-10 items-center rounded-xl px-4 text-sm font-semibold text-red-700 hover:bg-red-50"
                onClick={() => {
                  dispatch(clearCancellationError())
                  setCancelOpen(true)
                }}
                type="button"
              >
                Cancel appointment
              </button>
            ) : null}
          </div>
        </section>
      ) : (
        <EmptyState
          description="This appointment was not found in the patient's appointment list."
          title="Appointment not found"
        />
      )}
      <CancelAppointmentDialog
        appointment={cancelOpen ? appointment ?? null : null}
        isSubmitting={state.cancelingAppointmentId === appointmentId}
        onCancel={() => setCancelOpen(false)}
        onConfirm={() => void confirmCancellation()}
      />
    </div>
  )
}
