import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, RefreshCw } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { notifications } from '../../../components/common/notifications'
import { PageHeader } from '../../../components/common/PageHeader'
import { Button, EmptyState, ErrorState, Input, Select } from '../../../components/ui'
import { AppointmentStatus } from '../../../types'
import { getLocalDateString } from '../../../utils/localDate'
import {
  clearAppointmentStatusError,
  fetchDoctorAppointments,
  selectDoctorAppointments,
  selectDoctorState,
  updateDoctorAppointmentStatus,
} from '../doctorSlice'
import type { DoctorAppointment } from '../types/doctorAppointmentTypes'
import { AppointmentStatusDialog } from '../components/AppointmentStatusDialog'
import { DoctorAppointmentTable } from '../components/DoctorAppointmentTable'

function statusLabel(status: AppointmentStatus): string {
  return status
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function DoctorAppointmentsPage() {
  const dispatch = useAppDispatch()
  const [date, setDate] = useState(getLocalDateString)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | ''>('')
  const [selectedAppointment, setSelectedAppointment] =
    useState<DoctorAppointment | null>(null)
  const [selectedStatus, setSelectedStatus] =
    useState<AppointmentStatus | null>(null)
  const doctorState = useAppSelector(selectDoctorState)
  const appointmentQuery = useAppSelector((state) =>
    selectDoctorAppointments(state, date),
  )

  useEffect(() => {
    if (date) void dispatch(fetchDoctorAppointments(date))
  }, [date, dispatch])

  const filteredAppointments = useMemo(() => {
    const search = query.trim().toLocaleLowerCase()
    return appointmentQuery.items.filter((appointment) => {
      const matchesStatus = !statusFilter || appointment.status === statusFilter
      const patientName =
        typeof appointment.patientName === 'string'
          ? appointment.patientName
          : ''
      const reason =
        typeof appointment.reason === 'string' ? appointment.reason : ''
      const matchesSearch =
        !search ||
        patientName.toLocaleLowerCase().includes(search) ||
        reason.toLocaleLowerCase().includes(search) ||
        appointment.status.toLocaleLowerCase().includes(search) ||
        String(appointment.patientId).includes(search)
      return matchesStatus && matchesSearch
    })
  }, [appointmentQuery.items, query, statusFilter])

  function requestStatusChange(
    appointment: DoctorAppointment,
    status: AppointmentStatus,
  ) {
    if (status === appointment.status) return
    dispatch(clearAppointmentStatusError(appointment.id))
    setSelectedAppointment(appointment)
    setSelectedStatus(status)
  }

  function closeStatusDialog() {
    setSelectedAppointment(null)
    setSelectedStatus(null)
  }

  async function confirmStatusUpdate() {
    if (!selectedAppointment || !selectedStatus) return
    const appointmentId = selectedAppointment.id
    try {
      await dispatch(
        updateDoctorAppointmentStatus({
          appointmentId,
          status: selectedStatus,
        }),
      ).unwrap()
      closeStatusDialog()
      notifications.success('The hospital confirmed the appointment status update.')
      try {
        await dispatch(fetchDoctorAppointments(date)).unwrap()
      } catch {
        notifications.info(
          'The status update was confirmed, but the appointment list could not be refreshed.',
        )
      }
    } catch {
      return
    }
  }

  const retry = () => {
    if (date) void dispatch(fetchDoctorAppointments(date))
  }
  const statusErrors = doctorState.appointmentStatusErrors

  return (
    <div className="grid gap-7">
      <PageHeader
        description="Review the hospital's appointment records for any selected date."
        eyebrow="DOCTOR PORTAL"
        icon={CalendarDays}
        title="My appointments"
        action={
          <Button
            onClick={retry}
            variant="secondary"
          >
            <RefreshCw aria-hidden="true" className="size-4" />
            Refresh
          </Button>
        }
      />
      <div className="grid gap-4 rounded-card border border-slate-200 bg-white p-4 shadow-card sm:grid-cols-2 sm:p-5">
        <Input
          id="doctor-appointments-date"
          label="Appointment date"
          onChange={(event) => setDate(event.target.value)}
          type="date"
          value={date}
        />
        <Select
          id="doctor-appointments-status"
          label="Filter by status"
          onChange={(event) => {
            const value = event.target.value
            setStatusFilter(
              Object.values(AppointmentStatus).find(
                (status) => status === value,
              ) ?? '',
            )
          }}
          value={statusFilter}
        >
          <option value="">All statuses</option>
          {Object.values(AppointmentStatus).map((status) => (
            <option key={status} value={status}>
              {statusLabel(status)}
            </option>
          ))}
        </Select>
        <Input
          className="sm:col-span-2"
          id="doctor-appointments-search"
          label="Search appointments"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Patient, reason, status, or patient ID"
          value={query}
        />
      </div>
      {!date ? (
        <EmptyState
          description="Select a date to load the doctor's appointments."
          icon={<CalendarDays aria-hidden="true" className="size-5" />}
          title="Choose an appointment date"
        />
      ) : appointmentQuery.status === 'loading' ? (
        <div aria-label="Loading appointments" className="grid gap-3" role="status">
          <div className="h-24 animate-pulse rounded-card bg-slate-100" />
          <div className="h-24 animate-pulse rounded-card bg-slate-100" />
        </div>
      ) : appointmentQuery.status === 'failed' ? (
        <ErrorState
          description={appointmentQuery.error?.message ?? 'Unable to load appointments.'}
          onRetry={retry}
          title="Appointments could not be loaded"
        />
      ) : filteredAppointments.length === 0 ? (
        <EmptyState
          description={
            appointmentQuery.items.length > 0
              ? 'Try another search or status filter.'
              : 'The hospital returned no appointments for this date.'
          }
          icon={<CalendarDays aria-hidden="true" className="size-5" />}
          title={
            appointmentQuery.items.length > 0
              ? 'No matching appointments'
              : 'No appointments for this date'
          }
          action={
            appointmentQuery.items.length > 0 &&
            (query || statusFilter) ? (
              <Button
                onClick={() => {
                  setQuery('')
                  setStatusFilter('')
                }}
                variant="secondary"
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <DoctorAppointmentTable
          appointments={filteredAppointments}
          onRequestStatusChange={requestStatusChange}
          statusErrors={statusErrors}
          updatingIds={doctorState.updatingAppointmentIds}
        />
      )}
      <AppointmentStatusDialog
        appointment={selectedAppointment}
        error={
          selectedAppointment
            ? doctorState.appointmentStatusErrors[selectedAppointment.id]?.message ??
              null
            : null
        }
        isSubmitting={
          selectedAppointment !== null &&
          doctorState.updatingAppointmentIds.includes(selectedAppointment.id)
        }
        nextStatus={selectedStatus}
        onClose={closeStatusDialog}
        onConfirm={() => void confirmStatusUpdate()}
      />
    </div>
  )
}
