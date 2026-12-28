import { useEffect } from 'react'
import {
  ArrowRight,
  Building2,
  CalendarDays,
  FileText,
  Search,
  Stethoscope,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { PageHeader } from '../../../components/common/PageHeader'
import { Card, EmptyState, ErrorState, LoadingSpinner } from '../../../components/ui'
import { selectAuthUser } from '../../auth/authSlice'
import { DoctorCard } from '../components/DoctorCard'
import { fetchDoctors, selectDoctors } from '../patientSlice'
import { fetchMyAppointments, selectAppointmentState } from '../../appointments/appointmentSlice'
import {
  fetchPatientPrescriptions,
  selectPatientPrescriptionList,
} from '../../prescriptions/prescriptionSlice'
import { formatAppointmentDate } from '../../../utils/formatDate'
import { AppointmentStatusBadge } from '../../appointments/components/AppointmentBadges'

function QuickAction({
  label,
  to,
  icon: Icon,
}: {
  label: string
  to: string
  icon: LucideIcon
}) {
  return (
    <Link
      className="group flex min-h-[68px] min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 transition hover:border-brand-200 hover:bg-brand-50/50 focus-visible:outline"
      to={to}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
        <Icon aria-hidden="true" className="size-[18px]" />
      </span>
      <span className="min-w-0 flex-1 text-sm font-medium text-slate-700 group-hover:text-brand-800">
        {label}
      </span>
      <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-slate-400" />
    </Link>
  )
}

export function PatientDashboard() {
  const dispatch = useAppDispatch()
  const user = useAppSelector(selectAuthUser)
  const doctors = useAppSelector(selectDoctors)
  const appointments = useAppSelector(selectAppointmentState)
  const prescriptions = useAppSelector(selectPatientPrescriptionList)

  useEffect(() => {
    if (
      doctors.status === 'idle' ||
      (doctors.status === 'succeeded' &&
        doctors.requestedDepartmentId !== null)
    ) {
      void dispatch(fetchDoctors(undefined))
    }
  }, [dispatch, doctors.requestedDepartmentId, doctors.status])

  useEffect(() => {
    void dispatch(fetchMyAppointments(undefined))
    void dispatch(fetchPatientPrescriptions(undefined))
  }, [dispatch])

  return (
    <div className="grid gap-7">
      <PageHeader
        description="Discover hospital services and manage your care in one place."
        eyebrow="PATIENT PORTAL"
        title={user ? `Welcome back, ${user.name}` : 'Welcome to your care dashboard'}
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
        <Card
          description="Your most recent appointments."
          title="Appointments"
        >
          {appointments.listStatus === 'loading' ? (
            <LoadingSpinner label="Loading appointments" />
          ) : appointments.appointments.length > 0 ? (
            <div className="grid gap-3">
              {appointments.appointments.slice(0, 3).map((appointment) => (
                <Link
                  key={appointment.id}
                  to={`/patient/appointments/${appointment.id}`}
                  className="rounded-xl border border-slate-200 p-4 hover:border-brand-200"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-navy-950">{appointment.doctorName}</p>
                      <p className="mt-1 text-sm text-slate-500">
                        {formatAppointmentDate(appointment.appointmentDate)} · {appointment.startTime}
                      </p>
                    </div>
                    <AppointmentStatusBadge status={appointment.status} />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              description="Appointments you book will appear here."
              icon={<CalendarDays aria-hidden="true" className="size-5" />}
              title="No appointments yet"
            />
          )}
        </Card>
        <Card description="Start with a common task." title="Quick actions">
          <div className="grid gap-3">
            <QuickAction
              icon={Search}
              label="Find a doctor"
              to="/patient/doctors"
            />
            <QuickAction
              icon={Building2}
              label="Browse departments"
              to="/patient/departments"
            />
          </div>
        </Card>
      </div>
      <Card
        action={
          <Link
            className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-brand-800 hover:text-brand-950"
            to="/patient/doctors"
          >
            Browse all
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        }
        description="Doctor information is loaded from the hospital directory."
        title="Doctor discovery"
      >
        {doctors.status === 'loading' ? (
          <LoadingSpinner label="Loading doctors" />
        ) : doctors.status === 'failed' ? (
          <ErrorState
            description={doctors.error ?? 'Unable to load doctors.'}
            onRetry={() => void dispatch(fetchDoctors(undefined))}
            title="Doctor directory unavailable"
          />
        ) : doctors.items.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {doctors.items.slice(0, 3).map((doctor) => (
              <DoctorCard doctor={doctor} key={doctor.doctorId} />
            ))}
          </div>
        ) : (
          <EmptyState
            description="Doctor information will appear here when the hospital directory has data."
            icon={<Stethoscope aria-hidden="true" className="size-5" />}
            title="No doctors available"
          />
        )}
      </Card>
      <Card
        description="Your latest prescriptions."
        title="Recent prescriptions"
      >
        {prescriptions.status === 'loading' ? (
          <LoadingSpinner label="Loading prescriptions" />
        ) : prescriptions.items.length > 0 ? (
          <div className="grid gap-3">
            {prescriptions.items.slice(0, 3).map((prescription) => (
              <Link
                key={prescription.prescriptionId}
                to={`/patient/prescriptions/${prescription.prescriptionId}`}
                className="rounded-xl border border-slate-200 p-4 hover:border-brand-200"
              >
                <p className="font-semibold text-navy-950">{prescription.diagnosis}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {prescription.doctorName} · {formatAppointmentDate(prescription.appointmentDate)}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            description="Prescriptions issued by your doctors will appear here."
            icon={<FileText aria-hidden="true" className="size-5" />}
            title="No prescription data available"
          />
        )}
      </Card>
    </div>
  )
}
