import { Search } from 'lucide-react'
import { AppointmentStatus } from '../../../types'
import { Input, Select } from '../../../components/ui'

function labelForStatus(status: AppointmentStatus): string {
  return status
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function AppointmentFilters({
  status,
  search,
  onStatusChange,
  onSearchChange,
}: {
  status: AppointmentStatus | null
  search: string
  onStatusChange: (status: AppointmentStatus | null) => void
  onSearchChange: (search: string) => void
}) {
  return (
    <div className="grid gap-4 rounded-card border border-slate-200 bg-white p-4 shadow-card sm:grid-cols-2 sm:p-5">
      <Input
        endAdornment={<Search aria-hidden="true" className="size-4 text-slate-400" />}
        id="appointment-search"
        label="Search appointments"
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Doctor or department"
        value={search}
      />
      <Select
        id="appointment-status-filter"
        label="Appointment status"
        onChange={(event) => {
          const value = event.target.value
          onStatusChange(
            Object.values(AppointmentStatus).find(
              (statusValue) => statusValue === value,
            ) ?? null,
          )
        }}
        value={status ?? ''}
      >
        <option value="">All statuses</option>
        {Object.values(AppointmentStatus).map((item) => (
          <option key={item} value={item}>
            {labelForStatus(item)}
          </option>
        ))}
      </Select>
    </div>
  )
}
