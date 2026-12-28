import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, UserRoundPlus } from 'lucide-react'
import toast from 'react-hot-toast'
import { useForm, type FieldPath } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { PageHeader } from '../../../components/common/PageHeader'
import {
  Button,
  Card,
  ErrorState,
  Input,
  Select,
  Skeleton,
} from '../../../components/ui'
import {
  clearAdminCreateDoctorError,
  createAdminDoctor,
  fetchAdminDepartments,
  selectAdminDepartments,
  selectAdminState,
} from '../adminSlice'
import {
  adminDoctorSchema,
  type AdminDoctorFormInput,
} from '../schemas/adminSchemas'
import type {
  AdminApiError,
  CreateAdminDoctorRequest,
} from '../types/adminTypes'

const serverFieldNames = [
  'name',
  'email',
  'password',
  'phone',
  'departmentId',
  'specialization',
  'consultationFee',
  'slotDurationMins',
  'monthlyLeaveLimit',
] as const satisfies readonly FieldPath<AdminDoctorFormInput>[]

function isAdminApiError(value: unknown): value is AdminApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  )
}

export function AdminDoctorCreatePage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const departments = useAppSelector(selectAdminDepartments)
  const { createDoctorError, isCreatingDoctor } =
    useAppSelector(selectAdminState)
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    setError,
  } = useForm<AdminDoctorFormInput, unknown, CreateAdminDoctorRequest>({
    resolver: zodResolver(adminDoctorSchema),
    mode: 'onTouched',
    defaultValues: {
      name: '',
      email: '',
      password: '',
      phone: '',
      departmentId: '',
      specialization: '',
      consultationFee: '',
      slotDurationMins: '',
      monthlyLeaveLimit: '',
    },
  })

  useEffect(() => {
    if (departments.status === 'idle') {
      void dispatch(fetchAdminDepartments(undefined))
    }
  }, [departments.status, dispatch])

  async function submitDoctor(request: CreateAdminDoctorRequest) {
    try {
      await dispatch(createAdminDoctor(request)).unwrap()
      toast.success('Doctor account created.')
      navigate('/admin/doctors', { replace: true })
    } catch (error) {
      if (!isAdminApiError(error)) {
        toast.error('The doctor account could not be created. Please try again.')
        return
      }
      if (error.fieldErrors) {
        for (const field of serverFieldNames) {
          const message = error.fieldErrors[field]
          if (message) setError(field, { message, type: 'server' })
        }
      }
    }
  }

  return (
    <div className="grid min-w-0 gap-7">
      <PageHeader
        action={
          <Link
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
            to="/admin/doctors"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Doctor directory
          </Link>
        }
        description="Create a doctor account using the fields supported by the hospital API."
        eyebrow="SUPER ADMIN PORTAL"
        icon={UserRoundPlus}
        title="Add a doctor"
      />

      <Card
        description="New doctor credentials and clinical profile."
        title="Doctor details"
      >
        {departments.status === 'loading' || departments.status === 'idle' ? (
          <div aria-label="Loading departments" className="grid gap-4 sm:grid-cols-2" role="status">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton className="h-14 rounded-xl" key={index} />
            ))}
          </div>
        ) : departments.status === 'failed' ? (
          <ErrorState
            description={departments.error?.message ?? 'Unable to load departments.'}
            onRetry={() => void dispatch(fetchAdminDepartments(true))}
            title="Departments could not be loaded"
          />
        ) : departments.items.length === 0 ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
            No departments were returned by the API. A department must exist
            before a doctor can be created.
          </p>
        ) : (
          <form
            className="grid gap-5"
            noValidate
            onChange={() => {
              if (createDoctorError) dispatch(clearAdminCreateDoctorError())
            }}
            onSubmit={handleSubmit(submitDoctor)}
          >
            {createDoctorError ? (
              <p
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                role="alert"
              >
                {createDoctorError.message}
              </p>
            ) : null}
            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                autoComplete="name"
                error={errors.name?.message}
                id="doctor-name"
                label="Full name"
                {...register('name')}
              />
              <Input
                autoComplete="email"
                error={errors.email?.message}
                id="doctor-email"
                label="Email address"
                type="email"
                {...register('email')}
              />
              <Input
                autoComplete="new-password"
                error={errors.password?.message}
                id="doctor-password"
                label="Temporary password"
                type="password"
                {...register('password')}
              />
              <Input
                autoComplete="tel"
                error={errors.phone?.message}
                id="doctor-phone"
                label="Phone number"
                type="tel"
                {...register('phone')}
              />
              <Select
                error={errors.departmentId?.message}
                id="doctor-department"
                label="Department"
                {...register('departmentId')}
              >
                <option value="">Select a department</option>
                {departments.items.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </Select>
              <Input
                error={errors.specialization?.message}
                id="doctor-specialization"
                label="Specialization"
                {...register('specialization')}
              />
              <Input
                error={errors.consultationFee?.message}
                id="doctor-fee"
                label="Consultation fee (INR)"
                min="0"
                step="0.01"
                type="number"
                {...register('consultationFee')}
              />
              <Input
                error={errors.slotDurationMins?.message}
                id="doctor-slot-duration"
                label="Appointment slot duration (minutes)"
                min="1"
                step="1"
                type="number"
                {...register('slotDurationMins')}
              />
              <Input
                error={errors.monthlyLeaveLimit?.message}
                id="doctor-monthly-leave-limit"
                label="Monthly leave limit"
                min="0"
                step="1"
                type="number"
                {...register('monthlyLeaveLimit')}
              />
            </div>
            <div className="flex justify-end border-t border-slate-100 pt-5">
              <Button
                disabled={isSubmitting || isCreatingDoctor}
                type="submit"
              >
                {isSubmitting || isCreatingDoctor
                  ? 'Creating account…'
                  : 'Create doctor account'}
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  )
}
