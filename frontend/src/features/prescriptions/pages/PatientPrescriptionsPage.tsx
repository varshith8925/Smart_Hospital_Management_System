import { useEffect, useMemo, useState } from 'react'
import { FileText, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { PageHeader } from '../../../components/common/PageHeader'
import {
  EmptyState,
  ErrorState,
  Input,
  Skeleton,
} from '../../../components/ui'
import { fetchPatientPrescriptions, selectPatientPrescriptionList } from '../prescriptionSlice'
import { PrescriptionCard } from '../components/PrescriptionCard'

export function PatientPrescriptionsPage() {
  const dispatch = useAppDispatch()
  const prescriptions = useAppSelector(selectPatientPrescriptionList)
  const [search, setSearch] = useState('')
  const [date, setDate] = useState('')

  useEffect(() => {
    if (prescriptions.status === 'idle') {
      void dispatch(fetchPatientPrescriptions(undefined))
    }
  }, [dispatch, prescriptions.status])

  const filteredPrescriptions = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return prescriptions.items.filter((prescription) => {
      const matchesSearch =
        !query ||
        prescription.doctorName.toLocaleLowerCase().includes(query) ||
        prescription.diagnosis.toLocaleLowerCase().includes(query)
      return matchesSearch && (!date || prescription.appointmentDate === date)
    })
  }, [date, prescriptions.items, search])

  const retry = () => void dispatch(fetchPatientPrescriptions(true))

  return (
    <div className="grid min-w-0 gap-7">
      <PageHeader
        description="Review prescription records returned by the hospital."
        eyebrow="PATIENT PORTAL"
        icon={FileText}
        title="My prescriptions"
      />

      {prescriptions.status === 'loading' ||
      prescriptions.status === 'idle' ? (
        <div
          aria-label="Loading prescriptions"
          className="grid gap-4 md:grid-cols-2"
          role="status"
        >
          <Skeleton className="h-40 rounded-card" />
          <Skeleton className="h-40 rounded-card" />
        </div>
      ) : prescriptions.status === 'failed' ? (
        <ErrorState
          description={
            prescriptions.error?.message ??
            'Unable to load prescriptions returned by the hospital.'
          }
          onRetry={retry}
          title="Prescriptions could not be loaded"
        />
      ) : prescriptions.items.length === 0 ? (
        <EmptyState
          description="You can review prescriptions here after they are returned by the hospital."
          title="No prescriptions available yet."
          action={
            <Link
              className="inline-flex min-h-10 items-center justify-center rounded-xl bg-brand-700 px-4 text-sm font-medium text-white hover:bg-brand-800"
              to="/patient/appointments"
            >
              View appointments
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid min-w-0 gap-4 rounded-card border border-slate-200 bg-white p-4 shadow-card sm:grid-cols-2 sm:p-5">
            <Input
              endAdornment={
                <Search
                  aria-hidden="true"
                  className="size-4 text-slate-400"
                />
              }
              id="prescription-search"
              label="Search prescriptions"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Doctor name or diagnosis"
              value={search}
            />
            <Input
              id="prescription-date-filter"
              label="Filter by appointment date"
              onChange={(event) => setDate(event.target.value)}
              type="date"
              value={date}
            />
          </div>
          {filteredPrescriptions.length === 0 ? (
            <EmptyState
              description="Try another doctor, diagnosis, or appointment date."
              title="No matching prescriptions"
              action={
                <button
                  className="min-h-10 rounded-xl px-4 text-sm font-semibold text-brand-800 hover:bg-brand-50"
                  onClick={() => {
                    setSearch('')
                    setDate('')
                  }}
                  type="button"
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <ul className="grid min-w-0 gap-4 md:grid-cols-2">
              {filteredPrescriptions.map((prescription) => (
                <li className="min-w-0" key={prescription.prescriptionId}>
                  <PrescriptionCard prescription={prescription} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}
