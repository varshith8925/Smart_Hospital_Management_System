import { useEffect } from 'react'
import { FilePlus2, FileText, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { PageHeader } from '../../../components/common/PageHeader'
import {
  Card,
  EmptyState,
  ErrorState,
  Skeleton,
} from '../../../components/ui'
import { formatAppointmentDate } from '../../../utils/formatDate'
import {
  fetchDoctorAppointments,
  selectDoctorAppointments,
} from '../../doctor/doctorSlice'
import { getPatientIdIfAvailable } from '../../doctor/doctorAppointmentUtils'

function hasValidAppointmentId(id: unknown): id is number {
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0
}

export function DoctorPrescriptionsPage() {
  const dispatch = useAppDispatch()
  const appointments = useAppSelector((state) =>
    selectDoctorAppointments(state),
  )

  useEffect(() => {
    if (appointments.status === 'idle') {
      void dispatch(fetchDoctorAppointments(undefined))
    }
  }, [appointments.status, dispatch])

  const retry = () => void dispatch(fetchDoctorAppointments(undefined))

  return (
    <div className="grid min-w-0 gap-7">
      <PageHeader
        action={
          <Link
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-brand-800"
            to="/doctor/prescriptions/new"
          >
            <FilePlus2 aria-hidden="true" className="size-4" />
            Write prescription
          </Link>
        }
        description="Choose an appointment returned by the hospital to prepare a prescription."
        eyebrow="DOCTOR PORTAL"
        icon={FileText}
        title="Prescriptions"
      />
      {appointments.status === 'loading' ||
      appointments.status === 'idle' ? (
        <div
          aria-label="Loading appointments"
          className="grid gap-4 md:grid-cols-2"
          role="status"
        >
          <Skeleton className="h-44 rounded-card" />
          <Skeleton className="h-44 rounded-card" />
        </div>
      ) : appointments.status === 'failed' ? (
        <ErrorState
          description={
            appointments.error?.message ??
            'Unable to load appointments returned by the hospital.'
          }
          onRetry={retry}
          title="Appointments could not be loaded"
        />
      ) : appointments.items.length === 0 ? (
        <EmptyState
          description="No appointment records were returned by the hospital."
          icon={<FileText aria-hidden="true" className="size-5" />}
          title="No appointments available"
        />
      ) : (
        <section className="grid min-w-0 gap-4">
          <h2 className="text-lg font-semibold text-navy-950">
            Appointments returned by the hospital
          </h2>
          <ul className="grid min-w-0 gap-4 md:grid-cols-2">
            {appointments.items.map((appointment, index) => {
              const validAppointmentId = hasValidAppointmentId(
                appointment.id,
              )
              const patientId = getPatientIdIfAvailable(appointment)

              return (
                <li key={validAppointmentId ? appointment.id : index}>
                  <Card
                    action={
                      validAppointmentId ? (
                        <Link
                          className="inline-flex min-h-9 items-center justify-center gap-2 rounded-xl bg-brand-700 px-3 text-sm font-medium text-white shadow-sm hover:bg-brand-800"
                          to={`/doctor/prescriptions/new?appointmentId=${appointment.id}`}
                        >
                          <FilePlus2 aria-hidden="true" className="size-4" />
                          Write prescription
                        </Link>
                      ) : null
                    }
                    description={`${formatAppointmentDate(appointment.appointmentDate)} · ${appointment.startTime}–${appointment.endTime}`}
                    title={
                      typeof appointment.patientName === 'string'
                        ? appointment.patientName
                        : 'Patient name unavailable'
                    }
                  >
                    <dl className="grid min-w-0 gap-3 text-sm">
                      {validAppointmentId ? (
                        <div className="flex min-w-0 justify-between gap-3">
                          <dt className="text-slate-500">Appointment ID</dt>
                          <dd className="break-all font-medium text-slate-800">
                            {appointment.id}
                          </dd>
                        </div>
                      ) : null}
                      <div className="flex min-w-0 justify-between gap-3">
                        <dt className="text-slate-500">Department</dt>
                        <dd className="break-words text-right font-medium text-slate-800">
                          {appointment.departmentName}
                        </dd>
                      </div>
                      <div className="flex min-w-0 justify-between gap-3">
                        <dt className="text-slate-500">Status</dt>
                        <dd className="break-words text-right font-medium text-slate-800">
                          {appointment.status.replaceAll('_', ' ')}
                        </dd>
                      </div>
                    </dl>
                    {!validAppointmentId ? (
                      <p className="mt-4 text-sm text-amber-800">
                        A valid appointment ID was not returned, so a
                        prescription cannot be started for this record.
                      </p>
                    ) : null}
                    {patientId !== null ? (
                      <Link
                        className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-brand-800 hover:bg-brand-50"
                        to={`/doctor/patients/${patientId}/history`}
                      >
                        <UserRound aria-hidden="true" className="size-4" />
                        Review patient history
                      </Link>
                    ) : null}
                  </Card>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
