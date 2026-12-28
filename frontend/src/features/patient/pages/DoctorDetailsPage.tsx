import { useEffect } from 'react'
import { ArrowLeft, Stethoscope } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { PageHeader } from '../../../components/common/PageHeader'
import { EmptyState, ErrorState, Skeleton } from '../../../components/ui'
import { fetchDoctors, selectDoctors } from '../patientSlice'
import { AvailabilityCalendar } from '../components/AvailabilityCalendar'
import { DoctorProfile } from '../components/DoctorProfile'

function parseDoctorId(value: string | undefined): number | null {
  if (!value) return null
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
}

function availabilityDateFromState(value: unknown): string | undefined {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('availabilityDate' in value) ||
    typeof value.availabilityDate !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value.availabilityDate)
  ) {
    return undefined
  }
  return value.availabilityDate
}

export function DoctorDetailsPage() {
  const { doctorId: routeDoctorId } = useParams()
  const doctorId = parseDoctorId(routeDoctorId)
  const location = useLocation()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const doctors = useAppSelector(selectDoctors)
  const availabilityDate = availabilityDateFromState(location.state)

  useEffect(() => {
    if (
      doctorId !== null &&
      (doctors.status === 'idle' ||
        (doctors.status === 'succeeded' &&
          doctors.requestedDepartmentId !== null))
    ) {
      void dispatch(fetchDoctors(undefined))
    }
  }, [dispatch, doctorId, doctors.requestedDepartmentId, doctors.status])

  if (doctorId === null) return <Navigate replace to="/patient/doctors" />

  const doctor = doctors.items.find((item) => item.doctorId === doctorId)
  const retry = () => void dispatch(fetchDoctors(undefined))

  return (
    <div className="grid gap-7">
      <PageHeader
        action={
          <Link
            className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-brand-800 hover:bg-brand-50 focus-visible:outline"
            to="/patient/doctors"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            All doctors
          </Link>
        }
        description="Review the doctor's information and check date-specific availability."
        eyebrow="PATIENT PORTAL"
        icon={Stethoscope}
        title={doctor?.name ?? 'Doctor details'}
      />
      {doctors.status === 'loading' ? (
        <div aria-label="Loading doctor details" className="grid gap-5 lg:grid-cols-2" role="status">
          <Skeleton className="h-64 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </div>
      ) : doctors.status === 'failed' ? (
        <ErrorState
          description={doctors.error ?? 'Unable to load doctor details.'}
          onRetry={retry}
          title="Doctor information could not be loaded"
        />
      ) : doctor ? (
        <div className="grid min-w-0 gap-5 lg:grid-cols-2">
          <DoctorProfile doctor={doctor} />
          {doctor.active ? (
            <AvailabilityCalendar
              doctorId={doctor.doctorId}
              initialDate={availabilityDate}
              key={doctor.doctorId}
              onContinueToBooking={(selection) =>
                navigate('/patient/booking', { state: selection })
              }
            />
          ) : (
            <div className="flex min-h-52 items-center rounded-card border border-slate-200 bg-white p-6 text-sm leading-6 text-slate-600 shadow-card">
              Availability cannot be checked because this doctor is inactive.
            </div>
          )}
        </div>
      ) : (
        <EmptyState
          description="The doctor was not found in the doctor list returned by the hospital."
          icon={<Stethoscope aria-hidden="true" className="size-5" />}
          title="Doctor not found"
          action={
            <Link
              className="inline-flex min-h-10 items-center rounded-xl bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800"
              to="/patient/doctors"
            >
              Browse doctors
            </Link>
          }
        />
      )}
    </div>
  )
}
