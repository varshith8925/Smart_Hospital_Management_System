import { useEffect, useMemo, useState } from 'react'
import { Search, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { PageHeader } from '../../../components/common/PageHeader'
import { EmptyState, ErrorState, Input, Skeleton } from '../../../components/ui'
import { formatAppointmentDate } from '../../../utils/formatDate'
import {
  fetchDoctorAppointments,
  selectDoctorAppointments,
} from '../doctorSlice'
import { getPatientIdIfAvailable } from '../doctorAppointmentUtils'

interface PatientHistoryEntry {
  patientId: number
  patientName: string
  recentDate: string
}

export function DoctorPatientHistoryIndexPage() {
  const dispatch = useAppDispatch()
  const appointments = useAppSelector((state) =>
    selectDoctorAppointments(state),
  )
  const [search, setSearch] = useState('')

  useEffect(() => {
    void dispatch(fetchDoctorAppointments(undefined))
  }, [dispatch])

  const patients = useMemo(() => {
    const latestByPatient = new Map<number, PatientHistoryEntry>()
    appointments.items.forEach((appointment) => {
      const patientId = getPatientIdIfAvailable(appointment)
      if (
        patientId === null ||
        typeof appointment.patientName !== 'string' ||
        appointment.patientName.length === 0
      ) {
        return
      }
      const previous = latestByPatient.get(patientId)
      if (
        !previous ||
        appointment.appointmentDate > previous.recentDate
      ) {
        latestByPatient.set(patientId, {
          patientId,
          patientName: appointment.patientName,
          recentDate: appointment.appointmentDate,
        })
      }
    })
    return Array.from(latestByPatient.values())
      .filter(({ patientName, patientId }) => {
        const term = search.trim().toLocaleLowerCase()
        return (
          !term ||
          patientName.toLocaleLowerCase().includes(term) ||
          String(patientId).includes(term)
        )
      })
      .sort((left, right) => right.recentDate.localeCompare(left.recentDate))
  }, [appointments.items, search])

  const retry = () => void dispatch(fetchDoctorAppointments(undefined))

  return (
    <div className="grid gap-7">
      <PageHeader
        description="Patients are listed only when their ID is present in returned appointment records."
        eyebrow="DOCTOR PORTAL"
        icon={UsersRound}
        title="Patient history"
      />
      <Input
        endAdornment={<Search aria-hidden="true" className="size-4 text-slate-400" />}
        id="patient-history-search"
        label="Search patients"
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Patient name or ID"
        value={search}
      />
      {appointments.status === 'loading' ? (
        <div aria-label="Loading patient list" className="grid gap-3 md:grid-cols-2" role="status">
          <Skeleton className="h-28 rounded-card" />
          <Skeleton className="h-28 rounded-card" />
        </div>
      ) : appointments.status === 'failed' ? (
        <ErrorState
          description={appointments.error?.message ?? 'Unable to load patient appointments.'}
          onRetry={retry}
          title="Patient list could not be loaded"
        />
      ) : patients.length === 0 ? (
        <EmptyState
          description={
            appointments.items.length === 0
              ? 'No appointment records were returned.'
              : 'No returned appointment includes a patient ID and name that can be used to open history.'
          }
          icon={<UsersRound aria-hidden="true" className="size-5" />}
          title={appointments.items.length === 0 ? 'No patients to display' : 'No matching patient history'}
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {patients.map((patient) => (
            <li
              className="rounded-card border border-slate-200 bg-white p-5 shadow-card"
              key={patient.patientId}
            >
              <h2 className="font-semibold text-navy-950">
                {patient.patientName}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Patient ID {patient.patientId}
              </p>
              <p className="mt-3 text-sm text-slate-600">
                Most recent appointment: {formatAppointmentDate(patient.recentDate)}
              </p>
              <Link
                className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800"
                to={`/doctor/patients/${patient.patientId}/history`}
              >
                Open medical history
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
