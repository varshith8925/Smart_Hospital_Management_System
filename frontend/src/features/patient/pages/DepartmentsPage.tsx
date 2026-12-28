import { useEffect, useMemo, useState } from 'react'
import { Building2, Search } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { PageHeader } from '../../../components/common/PageHeader'
import { EmptyState, ErrorState, Input, Skeleton } from '../../../components/ui'
import { fetchDepartments, selectDepartments } from '../patientSlice'
import { DepartmentCard } from '../components/DepartmentCard'

export function DepartmentsPage() {
  const dispatch = useAppDispatch()
  const departments = useAppSelector(selectDepartments)
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (departments.status === 'idle') void dispatch(fetchDepartments())
  }, [departments.status, dispatch])

  const filteredDepartments = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    if (!query) return departments.items
    return departments.items.filter((department) =>
      department.name.toLocaleLowerCase().includes(query),
    )
  }, [departments.items, search])

  return (
    <div className="grid gap-7">
      <PageHeader
        description="Explore hospital specialties and find the right care team."
        eyebrow="PATIENT PORTAL"
        icon={Building2}
        title="Departments"
      />
      <Input
        endAdornment={<Search aria-hidden="true" className="size-4 text-slate-400" />}
        id="department-search"
        label="Search departments"
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search by department name"
        value={search}
      />
      {departments.status === 'loading' ? (
        <div aria-label="Loading departments" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" role="status">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              className="rounded-card border border-slate-200 bg-white p-5"
              key={index}
            >
              <Skeleton className="size-11" />
              <Skeleton className="mt-4 h-5 w-1/2" />
              <Skeleton className="mt-3 h-12 w-full" />
              <Skeleton className="mt-5 h-5 w-28" />
            </div>
          ))}
        </div>
      ) : departments.status === 'failed' ? (
        <ErrorState
          description={departments.error ?? 'Unable to load departments.'}
          onRetry={() => void dispatch(fetchDepartments())}
          title="Departments could not be loaded"
        />
      ) : filteredDepartments.length > 0 ? (
        <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredDepartments.map((department) => (
            <DepartmentCard department={department} key={department.id} />
          ))}
        </div>
      ) : (
        <EmptyState
          description={
            departments.items.length > 0
              ? 'Try a different department name.'
              : 'Department information will appear here when it is available.'
          }
          icon={<Building2 aria-hidden="true" className="size-5" />}
          title={
            departments.items.length > 0
              ? 'No matching departments'
              : 'No departments available'
          }
        />
      )}
    </div>
  )
}
