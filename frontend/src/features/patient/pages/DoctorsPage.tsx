import { useEffect, useMemo, useState } from 'react'
import { Stethoscope } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { PageHeader } from '../../../components/common/PageHeader'
import { EmptyState, ErrorState, Skeleton } from '../../../components/ui'
import { fetchDepartments, selectDepartments } from '../patientSlice'
import { fetchDoctors, selectDoctors } from '../patientSlice'
import { DoctorCard } from '../components/DoctorCard'
import { DoctorFilters } from '../components/DoctorFilters'

function parseDepartmentId(value: string | null): number | undefined {
  if (!value) return undefined
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined
}

export function DoctorsPage() {
  const dispatch = useAppDispatch()
  const doctors = useAppSelector(selectDoctors)
  const departments = useAppSelector(selectDepartments)
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const departmentId = parseDepartmentId(searchParams.get('departmentId'))

  useEffect(() => {
    void dispatch(fetchDoctors(departmentId))
  }, [departmentId, dispatch])

  useEffect(() => {
    if (departments.status === 'idle') void dispatch(fetchDepartments())
  }, [departments.status, dispatch])

  const filteredDoctors = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    if (!query) return doctors.items
    return doctors.items.filter(
      (doctor) =>
        doctor.name.toLocaleLowerCase().includes(query) ||
        doctor.specialization.toLocaleLowerCase().includes(query),
    )
  }, [doctors.items, search])

  function changeDepartment(nextDepartmentId: number | undefined) {
    const nextParams = new URLSearchParams(searchParams)
    if (nextDepartmentId === undefined) {
      nextParams.delete('departmentId')
    } else {
      nextParams.set('departmentId', String(nextDepartmentId))
    }
    setSearchParams(nextParams)
  }

  return (
    <div className="grid gap-7">
      <PageHeader
        description="Search the care team by name, specialty, or department."
        eyebrow="PATIENT PORTAL"
        icon={Stethoscope}
        title="Find a doctor"
      />
      {departments.status === 'failed' ? (
        <ErrorState
          description={departments.error ?? 'Unable to load departments.'}
          onRetry={() => void dispatch(fetchDepartments())}
          title="Department filters are unavailable"
        />
      ) : null}
      <DoctorFilters
        departments={departments.items}
        departmentId={departmentId}
        onDepartmentChange={changeDepartment}
        onSearchChange={setSearch}
        search={search}
      />
      {doctors.status === 'loading' ? (
        <div aria-label="Loading doctors" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" role="status">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              className="rounded-card border border-slate-200 bg-white p-5"
              key={index}
            >
              <div className="flex justify-between">
                <Skeleton className="size-11" />
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
              <Skeleton className="mt-4 h-5 w-2/3" />
              <Skeleton className="mt-3 h-4 w-1/2" />
              <Skeleton className="mt-3 h-8 w-full" />
              <Skeleton className="mt-5 h-12 w-full" />
            </div>
          ))}
        </div>
      ) : doctors.status === 'failed' ? (
        <ErrorState
          description={doctors.error ?? 'Unable to load doctors.'}
          onRetry={() => void dispatch(fetchDoctors(departmentId))}
          title="Doctors could not be loaded"
        />
      ) : filteredDoctors.length > 0 ? (
        <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredDoctors.map((doctor) => (
            <DoctorCard doctor={doctor} key={doctor.doctorId} />
          ))}
        </div>
      ) : (
        <EmptyState
          description={
            doctors.items.length > 0
              ? 'Try another name or specialization.'
              : 'No doctor information is currently available for this selection.'
          }
          icon={<Stethoscope aria-hidden="true" className="size-5" />}
          title={doctors.items.length > 0 ? 'No matching doctors' : 'No doctors available'}
        />
      )}
    </div>
  )
}
