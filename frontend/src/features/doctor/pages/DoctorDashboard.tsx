import { useEffect } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  Activity,
  ArrowRight,
  CalendarDays,
  ClipboardList,
  Clock3,
  FileText,
  UsersRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { PageHeader } from '../../../components/common/PageHeader'
import { notifications } from '../../../components/common/notifications'
import { Card, EmptyState, ErrorState, Skeleton } from '../../../components/ui'
import { AppointmentStatusBadge } from '../../appointments/components/AppointmentBadges'
import { selectAuthUser } from '../../auth/authSlice'
import { formatAppointmentDate } from '../../../utils/formatDate'
import { getLocalDateString } from '../../../utils/localDate'
import {
  fetchDoctorAppointments,
  fetchDoctorLeaves,
  fetchWorkingHours,
  selectDoctorAppointments,
  selectDoctorState,
} from '../doctorSlice'
import { getPatientIdIfAvailable } from '../doctorAppointmentUtils'
import type { DoctorAppointment } from '../types/doctorAppointmentTypes'
import { AppointmentStatus, DayOfWeek, LeaveStatus } from '../../../types'

function PatientHistoryLink({
  appointment,
}: {
  appointment: DoctorAppointment
}) {
  const patientId = getPatientIdIfAvailable(appointment)
  return patientId === null ? (
    <span className="text-slate-500">Patient history unavailable</span>
  ) : (
    <Link
      className="font-medium text-brand-800 hover:underline"
      to={`/doctor/patients/${patientId}/history`}
    >
      {appointment.patientName}
    </Link>
  )
}

function QuickAction({ label, to, icon: Icon }: {
  label: string
  to: string
  icon: LucideIcon
}) {
  return (
    <Link
      className="group flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:border-brand-200 hover:bg-brand-50/50"
      to={to}
    >
      <Icon aria-hidden="true" className="size-5 text-brand-700" />
      <span className="min-w-0 flex-1">{label}</span>
      <ArrowRight aria-hidden="true" className="size-4 text-slate-400" />
    </Link>
  )
}

export function DoctorDashboard() {
  const dispatch = useAppDispatch()
  const user = useAppSelector(selectAuthUser)
  const doctorState = useAppSelector(selectDoctorState)
  const appointments = useAppSelector((state) =>
    selectDoctorAppointments(state),
  )
  const today = getLocalDateString()
  const todaysAppointments = appointments.items
    .filter((appointment) => appointment.appointmentDate === today)
    .sort((left, right) => left.startTime.localeCompare(right.startTime))
  const recentAppointments = [...appointments.items]
    .sort((left, right) =>
      `${right.appointmentDate}T${right.startTime}`.localeCompare(
        `${left.appointmentDate}T${left.startTime}`,
      ),
    )
    .slice(0, 5)
  const activeIntervals = doctorState.workingHours.filter(
    (interval) => interval.active,
  )
  const activeDays = new Set(activeIntervals.map(({ dayOfWeek }) => dayOfWeek))
  const activeSchedule = Object.values(DayOfWeek)
    .map((dayOfWeek) => {
      const intervals = activeIntervals
        .filter((interval) => interval.dayOfWeek === dayOfWeek)
        .sort((left, right) => left.startTime.localeCompare(right.startTime))
      return intervals.length > 0
        ? {
            day:
              dayOfWeek.charAt(0) + dayOfWeek.slice(1).toLowerCase(),
            hours: intervals
              .map(({ startTime, endTime }) => `${startTime}–${endTime}`)
              .join(', '),
          }
        : null
    })
    .filter((day): day is { day: string; hours: string } => day !== null)
  const pendingLeaves = doctorState.leaveRequests.filter(
    ({ status }) => status === LeaveStatus.PENDING,
  )
  const appointmentStatusCounts = Object.entries(
    appointments.items.reduce<Record<AppointmentStatus, number>>(
      (counts, appointment) => {
        counts[appointment.status] += 1
        return counts
      },
      {
        [AppointmentStatus.PENDING_PAYMENT]: 0,
        [AppointmentStatus.CONFIRMED]: 0,
        [AppointmentStatus.COMPLETED]: 0,
        [AppointmentStatus.CANCELLED]: 0,
        [AppointmentStatus.RESCHEDULED]: 0,
      },
    ),
  ).filter(([, count]) => count > 0)

  useEffect(() => {
    void dispatch(fetchDoctorAppointments(undefined))
    void dispatch(fetchWorkingHours())
    void dispatch(fetchDoctorLeaves())
  }, [dispatch])

  const retryAppointments = () =>
    void dispatch(fetchDoctorAppointments(undefined))
  const retryWorkingHours = () => void dispatch(fetchWorkingHours())
  const retryLeaves = () => void dispatch(fetchDoctorLeaves())

  async function retryAll() {
    const results = await Promise.all([
      dispatch(fetchDoctorAppointments(undefined)).unwrap(),
      dispatch(fetchWorkingHours()).unwrap(),
      dispatch(fetchDoctorLeaves()).unwrap(),
    ]).then(
      () => true,
      () => false,
    )
    if (!results) notifications.error('Some dashboard information could not be refreshed.')
  }

  return (
    <div className="grid gap-7">
      <PageHeader
        description="Your schedule, working hours, and leave requests from the hospital."
        eyebrow="DOCTOR PORTAL"
        icon={Activity}
        title={`Welcome, ${user?.name ?? 'Doctor'}`}
        action={
          <button
            className="inline-flex min-h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            onClick={() => void retryAll()}
            type="button"
          >
            Refresh overview
          </button>
        }
      />

      <div className="grid gap-5 xl:grid-cols-2">
        <Card
          description={`Appointments on ${today}.`}
          title="Today's appointments"
          action={
            <Link
              className="text-sm font-semibold text-brand-800 hover:underline"
              to="/doctor/appointments"
            >
              View all
            </Link>
          }
        >
          {appointments.status === 'loading' ? (
            <Skeleton aria-label="Loading today's appointments" className="h-36" />
          ) : appointments.status === 'failed' ? (
            <ErrorState
              description={appointments.error?.message ?? 'Unable to load appointments.'}
              onRetry={retryAppointments}
              title="Today's appointments could not be loaded"
            />
          ) : todaysAppointments.length === 0 ? (
            <EmptyState
              description="The hospital returned no appointments for today."
              icon={<CalendarDays aria-hidden="true" className="size-5" />}
              title="No appointments today"
            />
          ) : (
            <ul className="grid gap-3">
              {todaysAppointments.map((appointment) => (
                <li
                  className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3"
                  key={appointment.id}
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-800">
                      <PatientHistoryLink appointment={appointment} />
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {appointment.startTime} – {appointment.endTime}
                    </p>
                  </div>
                  <AppointmentStatusBadge status={appointment.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          description="Counts derived from the appointment list returned by the hospital."
          title="Appointment overview"
        >
          {appointments.status === 'loading' ? (
            <Skeleton aria-label="Loading appointment overview" className="h-36" />
          ) : appointments.status === 'failed' ? (
            <ErrorState
              description={appointments.error?.message ?? 'Unable to load appointments.'}
              onRetry={retryAppointments}
              title="Appointment overview unavailable"
            />
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Returned appointments</p>
                <p className="mt-1 text-2xl font-semibold text-navy-950">
                  {appointments.items.length}
                </p>
              </div>
              {appointmentStatusCounts.length === 0 ? (
                <p className="col-span-2 text-sm text-slate-500">
                  No appointment statuses were returned.
                </p>
              ) : appointmentStatusCounts.map(([status, count]) => (
                  <div className="rounded-xl bg-slate-50 p-4" key={status}>
                    <p className="text-xs text-slate-500">
                      {status.toLowerCase().replace(/_/g, ' ')}
                    </p>
                    <p className="mt-1 text-xl font-semibold text-navy-950">{count}</p>
                  </div>
                ))}
            </div>
          )}
        </Card>

        <Card
          description="A summary derived from your saved weekly schedule."
          title="Working hours"
          action={
            <Link
              className="text-sm font-semibold text-brand-800 hover:underline"
              to="/doctor/working-hours"
            >
              Manage
            </Link>
          }
        >
          {doctorState.workingHoursStatus === 'loading' ? (
            <Skeleton aria-label="Loading working hours" className="h-28" />
          ) : doctorState.workingHoursStatus === 'failed' ? (
            <ErrorState
              description={doctorState.workingHoursError?.message ?? 'Unable to load working hours.'}
              onRetry={retryWorkingHours}
              title="Working hours unavailable"
            />
          ) : doctorState.workingHours.length === 0 ? (
            <EmptyState
              description="No working intervals were returned."
              icon={<Clock3 aria-hidden="true" className="size-5" />}
              title="No working hours to display"
            />
          ) : (
            <dl className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 p-4">
                <dt className="text-xs text-slate-500">Active days</dt>
                <dd className="mt-1 text-2xl font-semibold text-navy-950">
                  {activeDays.size}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <dt className="text-xs text-slate-500">Active intervals</dt>
                <dd className="mt-1 text-2xl font-semibold text-navy-950">
                  {activeIntervals.length}
                </dd>
              </div>
              <div className="col-span-2 text-sm text-slate-600">
                {activeSchedule.length > 0 ? (
                  <ul className="grid gap-1 sm:grid-cols-2">
                    {activeSchedule.map(({ day, hours }) => (
                      <li key={day}>
                        <span className="font-medium text-slate-700">{day}:</span>{' '}
                        {hours}
                      </li>
                    ))}
                  </ul>
                ) : (
                  'No active days'
                )}
              </div>
            </dl>
          )}
        </Card>

        <Card
          description="Request status is reported by the hospital."
          title="Leave requests"
          action={
            <Link
              className="text-sm font-semibold text-brand-800 hover:underline"
              to="/doctor/leaves"
            >
              View requests
            </Link>
          }
        >
          {doctorState.leavesStatus === 'loading' ? (
            <Skeleton aria-label="Loading leave requests" className="h-28" />
          ) : doctorState.leavesStatus === 'failed' ? (
            <ErrorState
              description={doctorState.leavesError?.message ?? 'Unable to load leave requests.'}
              onRetry={retryLeaves}
              title="Leave request summary unavailable"
            />
          ) : doctorState.leaveRequests.length === 0 ? (
            <EmptyState
              description="No leave requests were returned."
              icon={<ClipboardList aria-hidden="true" className="size-5" />}
              title="No leave requests"
            />
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-amber-50 p-4">
                <p className="text-xs text-amber-800">Pending</p>
                <p className="mt-1 text-2xl font-semibold text-amber-950">
                  {pendingLeaves.length}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">All returned requests</p>
                <p className="mt-1 text-2xl font-semibold text-navy-950">
                  {doctorState.leaveRequests.length}
                </p>
              </div>
            </div>
          )}
        </Card>

        <Card
          className="xl:col-span-2"
          description="Most recent records from the returned appointment list."
          title="Recent appointments"
        >
          {appointments.status === 'loading' ? (
            <Skeleton aria-label="Loading recent appointments" className="h-28" />
          ) : appointments.status === 'failed' ? (
            <ErrorState
              description={appointments.error?.message ?? 'Unable to load appointments.'}
              onRetry={retryAppointments}
              title="Recent appointments unavailable"
            />
          ) : recentAppointments.length === 0 ? (
            <EmptyState
              description="Appointment records will appear here when returned by the hospital."
              icon={<FileText aria-hidden="true" className="size-5" />}
              title="No recent appointments"
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {recentAppointments.map((appointment) => (
                <div
                  className="min-w-0 rounded-xl border border-slate-100 p-4"
                  key={appointment.id}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="truncate font-medium text-slate-800">
                      <PatientHistoryLink appointment={appointment} />
                    </p>
                    <AppointmentStatusBadge status={appointment.status} />
                  </div>
                  <p className="mt-2 text-sm text-slate-500">
                    {formatAppointmentDate(appointment.appointmentDate)} ·{' '}
                    {appointment.startTime}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card description="Shortcuts to common doctor portal tasks." title="Quick actions">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <QuickAction icon={CalendarDays} label="My appointments" to="/doctor/appointments" />
          <QuickAction icon={Clock3} label="Working hours" to="/doctor/working-hours" />
          <QuickAction icon={ClipboardList} label="Leave requests" to="/doctor/leaves" />
          <QuickAction icon={UsersRound} label="Patient history" to="/doctor/patient-history" />
        </div>
      </Card>
    </div>
  )
}
