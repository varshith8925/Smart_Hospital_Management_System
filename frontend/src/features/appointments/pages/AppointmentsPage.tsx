import { useEffect, useMemo, useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { PageHeader } from '../../../components/common/PageHeader'
import { notifications } from '../../../components/common/notifications'
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingSpinner,
  Tabs,
} from '../../../components/ui'
import { getLocalDateString } from '../../../utils/localDate'
import { AppointmentFilters } from '../components/AppointmentFilters'
import { AppointmentTable } from '../components/AppointmentTable'
import { CancelAppointmentDialog } from '../components/CancelAppointmentDialog'
import {
  cancelAppointment,
  clearCancellationError,
  fetchMyAppointments,
  selectAppointmentState,
  setAppointmentStatusFilter,
} from '../appointmentSlice'
import type { Appointment } from '../types/appointmentTypes'

type DateRange = 'all' | 'upcoming' | 'past'

export function AppointmentsPage() {
  const dispatch = useAppDispatch()
  const state = useAppSelector(selectAppointmentState)
  const [search, setSearch] = useState('')
  const [dateRange, setDateRange] = useState<DateRange>('all')
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null)
  const today = getLocalDateString()

  useEffect(() => {
    void dispatch(fetchMyAppointments(state.statusFilter ?? undefined))
  }, [dispatch, state.statusFilter])

  const filteredAppointments = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return state.appointments.filter((appointment) => {
      const matchesSearch =
        !query ||
        appointment.doctorName.toLocaleLowerCase().includes(query) ||
        appointment.departmentName.toLocaleLowerCase().includes(query)
      const isUpcoming = appointment.appointmentDate >= today
      const matchesRange =
        dateRange === 'all' ||
        (dateRange === 'upcoming' && isUpcoming) ||
        (dateRange === 'past' && !isUpcoming)
      return matchesSearch && matchesRange
    })
  }, [dateRange, search, state.appointments, today])

  async function confirmCancellation() {
    if (!cancelTarget) return
    const appointmentId = cancelTarget.id
    try {
      await dispatch(cancelAppointment(appointmentId)).unwrap()
      setCancelTarget(null)
      notifications.success('The hospital accepted the cancellation request.')
      try {
        await dispatch(
          fetchMyAppointments(state.statusFilter ?? undefined),
        ).unwrap()
      } catch {
        notifications.info(
          'Cancellation was accepted, but the appointment list could not be refreshed.',
        )
      }
    } catch {
      return
    }
  }

  function openCancellation(appointment: Appointment) {
    dispatch(clearCancellationError())
    setCancelTarget(appointment)
  }

  const retry = () =>
    void dispatch(fetchMyAppointments(state.statusFilter ?? undefined))

  return (
    <div className="grid gap-7">
      <PageHeader
        action={
          <Link
            className="inline-flex min-h-10 items-center rounded-xl bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800"
            to="/patient/doctors"
          >
            Find a doctor
          </Link>
        }
        description="Review upcoming and past visits, payment status, and appointment details."
        eyebrow="PATIENT PORTAL"
        icon={CalendarDays}
        title="My appointments"
      />
      {state.cancellationError ? (
        <div
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {state.cancellationError.message}
        </div>
      ) : null}
      <AppointmentFilters
        onSearchChange={setSearch}
        onStatusChange={(status) =>
          dispatch(setAppointmentStatusFilter(status))
        }
        search={search}
        status={state.statusFilter}
      />
      <Tabs
        onChange={(value) => {
          if (value === 'all' || value === 'upcoming' || value === 'past') {
            setDateRange(value)
          }
        }}
        tabs={[
          { value: 'all', label: 'All dates' },
          { value: 'upcoming', label: 'Upcoming' },
          { value: 'past', label: 'Past' },
        ]}
        value={dateRange}
      />
      {state.listStatus === 'idle' || state.listStatus === 'loading' ? (
        <LoadingSpinner label="Loading appointments" />
      ) : state.listStatus === 'failed' ? (
        <ErrorState
          description={state.listError?.message ?? 'Unable to load appointments.'}
          onRetry={retry}
          title="Appointments could not be loaded"
        />
      ) : filteredAppointments.length > 0 ? (
        <AppointmentTable
          appointments={filteredAppointments}
          cancelingId={state.cancelingAppointmentId}
          onCancel={openCancellation}
        />
      ) : (
        <EmptyState
          description={
            state.appointments.length > 0
              ? 'Try changing the date, status, or search filters.'
              : 'Appointments you book will appear here.'
          }
          icon={<CalendarDays aria-hidden="true" className="size-5" />}
          title={
            state.appointments.length > 0
              ? 'No matching appointments'
              : 'No appointments yet'
          }
          action={
            state.appointments.length === 0 ? (
              <Button
                onClick={() => dispatch(setAppointmentStatusFilter(null))}
                variant="secondary"
              >
                Clear status filter
              </Button>
            ) : undefined
          }
        />
      )}
      <CancelAppointmentDialog
        appointment={cancelTarget}
        isSubmitting={state.cancelingAppointmentId === cancelTarget?.id}
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => void confirmCancellation()}
      />
    </div>
  )
}
