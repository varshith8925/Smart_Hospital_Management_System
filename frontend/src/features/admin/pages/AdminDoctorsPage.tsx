import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, RefreshCw, Search, Stethoscope } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { PageHeader } from '../../../components/common/PageHeader'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Skeleton,
} from '../../../components/ui'
import { formatCurrency } from '../../../utils/formatCurrency'
import {
  fetchAdminDoctors,
  selectAdminDoctors,
  selectAdminState,
  updateAdminDoctorStatus,
} from '../adminSlice'
import type { AdminDoctor } from '../types/adminTypes'

export function AdminDoctorsPage() {
  const dispatch = useAppDispatch()
  const doctors = useAppSelector(selectAdminDoctors)
  const { doctorStatusErrors, updatingDoctorIds } =
    useAppSelector(selectAdminState)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedDoctor, setSelectedDoctor] = useState<AdminDoctor | null>(null)

  useEffect(() => {
    if (doctors.status === 'idle') {
      void dispatch(fetchAdminDoctors(undefined))
    }
  }, [dispatch, doctors.status])

  const filteredDoctors = useMemo(() => {
    const query = searchTerm.trim().toLocaleLowerCase()
    if (!query) return doctors.items
    return doctors.items.filter((doctor) =>
      `${doctor.name} ${doctor.departmentName} ${doctor.specialization}`
        .toLocaleLowerCase()
        .includes(query),
    )
  }, [doctors.items, searchTerm])

  async function confirmStatusChange() {
    if (!selectedDoctor) return
    const active = !selectedDoctor.active
    try {
      await dispatch(
        updateAdminDoctorStatus({ doctorId: selectedDoctor.doctorId, active }),
      ).unwrap()
      toast.success(`Doctor ${active ? 'activated' : 'deactivated'}.`)
      setSelectedDoctor(null)
    } catch {
      // The rejected action stores its contract error in the doctor-status state.
    }
  }

  const selectedError = selectedDoctor
    ? doctorStatusErrors[selectedDoctor.doctorId]
    : undefined
  const selectedIsUpdating = selectedDoctor
    ? updatingDoctorIds.includes(selectedDoctor.doctorId)
    : false

  return (
    <div className="grid min-w-0 gap-7">
      <PageHeader
        action={
          <Link
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-brand-800"
            to="/admin/doctors/new"
          >
            <Plus aria-hidden="true" className="size-4" />
            Add doctor
          </Link>
        }
        description="Create doctor accounts and manage the status of doctors returned by the documented directory endpoint."
        eyebrow="SUPER ADMIN PORTAL"
        icon={Stethoscope}
        title="Doctors"
      />

      <div
        className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm leading-6 text-blue-900"
        role="note"
      >
        The API contract does not define an admin doctor-list endpoint. This
        directory uses the public doctor listing; inactive doctors omitted by
        that response cannot be located here for status changes.
      </div>

      <Card
        action={
          <Button
            aria-label="Refresh doctors"
            disabled={doctors.status === 'loading'}
            iconOnly
            onClick={() => void dispatch(fetchAdminDoctors(true))}
            variant="secondary"
          >
            <RefreshCw
              aria-hidden="true"
              className={`size-4 ${doctors.status === 'loading' ? 'animate-spin' : ''}`}
            />
          </Button>
        }
        title="Doctor directory"
      >
        <div className="mb-5 max-w-md">
          <Input
            id="doctor-search"
            label="Search doctors"
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Name, department, or specialization"
            value={searchTerm}
            endAdornment={<Search aria-hidden="true" className="size-4 text-slate-400" />}
          />
        </div>

        {doctors.status === 'loading' || doctors.status === 'idle' ? (
          <div aria-label="Loading doctors" className="grid gap-4 md:grid-cols-2" role="status">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton className="h-48 rounded-xl" key={index} />
            ))}
          </div>
        ) : doctors.status === 'failed' ? (
          <ErrorState
            description={doctors.error?.message ?? 'Unable to load doctors.'}
            onRetry={() => void dispatch(fetchAdminDoctors(true))}
            title="Doctor directory could not be loaded"
          />
        ) : doctors.items.length === 0 ? (
          <EmptyState
            action={
              <Link className="font-semibold text-brand-700 hover:text-brand-800" to="/admin/doctors/new">
                Create a doctor account
              </Link>
            }
            description="No doctor records were returned by the doctor listing API."
            title="No doctors found"
          />
        ) : filteredDoctors.length === 0 ? (
          <EmptyState
            description="Try another doctor name, department, or specialization."
            title="No matching doctors"
          />
        ) : (
          <div className="grid min-w-0 gap-4 md:grid-cols-2">
            {filteredDoctors.map((doctor) => {
              const actionError = doctorStatusErrors[doctor.doctorId]
              const isUpdating = updatingDoctorIds.includes(doctor.doctorId)
              return (
                <article
                  className="min-w-0 rounded-xl border border-slate-200 p-4 sm:p-5"
                  key={doctor.doctorId}
                >
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="break-words font-semibold text-navy-950">
                        {doctor.name}
                      </h2>
                      <p className="mt-1 break-all text-sm text-slate-500">
                        {doctor.email}
                      </p>
                    </div>
                    <Badge tone={doctor.active ? 'success' : 'neutral'}>
                      {doctor.active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-slate-500">Department</dt>
                      <dd className="mt-0.5 break-words font-medium text-slate-800">
                        {doctor.departmentName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Specialization</dt>
                      <dd className="mt-0.5 break-words font-medium text-slate-800">
                        {doctor.specialization}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Consultation fee</dt>
                      <dd className="mt-0.5 font-medium text-slate-800">
                        {formatCurrency(doctor.consultationFee)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Slot duration</dt>
                      <dd className="mt-0.5 font-medium text-slate-800">
                        {doctor.slotDurationMins} minutes
                      </dd>
                    </div>
                  </dl>
                  {actionError ? (
                    <p className="mt-3 text-sm text-red-700" role="alert">
                      {actionError.message}
                    </p>
                  ) : null}
                  <div className="mt-4 flex justify-end border-t border-slate-100 pt-4">
                    <Button
                      disabled={isUpdating}
                      onClick={() => setSelectedDoctor(doctor)}
                      variant={doctor.active ? 'danger' : 'secondary'}
                    >
                      {isUpdating
                        ? 'Updating…'
                        : doctor.active
                          ? 'Deactivate'
                          : 'Activate'}
                    </Button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </Card>

      <Modal
        onClose={() => {
          if (!selectedIsUpdating) setSelectedDoctor(null)
        }}
        open={Boolean(selectedDoctor)}
        title={`${selectedDoctor?.active ? 'Deactivate' : 'Activate'} doctor`}
      >
        <p className="text-sm leading-6 text-slate-600">
          {selectedDoctor?.active
            ? `Deactivate ${selectedDoctor.name}? The backend will update this doctor's status.`
            : `Activate ${selectedDoctor?.name ?? 'this doctor'}? The backend will update this doctor's status.`}
        </p>
        {selectedError ? (
          <p className="mt-3 text-sm text-red-700" role="alert">
            {selectedError.message}
          </p>
        ) : null}
        <div className="mt-6 flex justify-end gap-2">
          <Button
            disabled={selectedIsUpdating}
            onClick={() => setSelectedDoctor(null)}
            variant="secondary"
          >
            Cancel
          </Button>
          <Button
            disabled={selectedIsUpdating}
            onClick={() => void confirmStatusChange()}
            variant={selectedDoctor?.active ? 'danger' : 'primary'}
          >
            {selectedIsUpdating ? 'Updating…' : 'Confirm'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
