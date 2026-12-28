import { Search } from 'lucide-react'
import { Input, Select } from '../../../components/ui'
import type { Department } from '../types/departmentTypes'

interface DoctorFiltersProps {
  departments: Department[]
  departmentId: number | undefined
  search: string
  onDepartmentChange: (departmentId: number | undefined) => void
  onSearchChange: (search: string) => void
}

export function DoctorFilters({
  departments,
  departmentId,
  search,
  onDepartmentChange,
  onSearchChange,
}: DoctorFiltersProps) {
  return (
    <div className="grid gap-4 rounded-card border border-slate-200 bg-white p-4 shadow-card sm:grid-cols-2 sm:p-5">
      <Input
        id="doctor-search"
        label="Search doctors"
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Name or specialization"
        value={search}
        endAdornment={<Search aria-hidden="true" className="size-4 text-slate-400" />}
      />
      <Select
        id="department-filter"
        label="Department"
        onChange={(event) => {
          const selected = event.target.value
          onDepartmentChange(selected ? Number(selected) : undefined)
        }}
        value={departmentId === undefined ? '' : String(departmentId)}
      >
        <option value="">All departments</option>
        {departments.map((department) => (
          <option key={department.id} value={department.id}>
            {department.name}
          </option>
        ))}
      </Select>
    </div>
  )
}
