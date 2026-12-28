import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { notifications } from '../../../components/common/notifications'
import { Button, Input } from '../../../components/ui'
import { toAuthError } from '../authErrors'
import { registerPatient, selectAuthLoading } from '../authSlice'
import { registerSchema, type RegisterFormValues } from '../authSchemas'
import type { PatientRegistrationRequest } from '../authTypes'

export function RegisterForm() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const isLoading = useAppSelector(selectAuthLoading)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [serverMessage, setServerMessage] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      phone: '',
      bloodGroup: '',
    },
  })

  const onSubmit = handleSubmit(async (values) => {
    setServerMessage(null)
    clearErrors('root')
    const patientDetails: PatientRegistrationRequest = {
      name: values.name,
      email: values.email,
      password: values.password,
      phone: values.phone,
      age: values.age,
      bloodGroup: values.bloodGroup,
    }
    try {
      await dispatch(registerPatient(patientDetails)).unwrap()
      notifications.success('Your patient account has been created.')
      navigate('/login', { replace: true })
    } catch (error: unknown) {
      const authError = toAuthError(error)
      setServerMessage(authError.message)
      for (const field of [
        'name',
        'email',
        'password',
        'phone',
        'age',
        'bloodGroup',
      ] as const) {
        const message = authError.fieldErrors?.[field]
        if (message) setError(field, { type: 'server', message })
      }
      setError('root.server', { type: 'server', message: authError.message })
    }
  })

  return (
    <form className="grid gap-4" noValidate onSubmit={onSubmit}>
      {serverMessage ? (
        <div
          aria-live="polite"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {serverMessage}
        </div>
      ) : null}
      <Input
        autoComplete="name"
        error={errors.name?.message}
        id="name"
        label="Full name"
        placeholder="Your full name"
        {...register('name')}
      />
      <Input
        autoComplete="email"
        error={errors.email?.message}
        id="email"
        label="Email address"
        placeholder="you@example.com"
        type="email"
        {...register('email')}
      />
      <Input
        autoComplete="new-password"
        endAdornment={
          <button
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            onClick={() => setShowPassword((visible) => !visible)}
            type="button"
          >
            {showPassword ? (
              <EyeOff aria-hidden="true" className="size-4" />
            ) : (
              <Eye aria-hidden="true" className="size-4" />
            )}
          </button>
        }
        error={errors.password?.message}
        id="register-password"
        label="Password"
        placeholder="At least 8 characters"
        type={showPassword ? 'text' : 'password'}
        {...register('password')}
      />
      <Input
        autoComplete="new-password"
        endAdornment={
          <button
            aria-label={showConfirmation ? 'Hide confirmation' : 'Show confirmation'}
            className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            onClick={() => setShowConfirmation((visible) => !visible)}
            type="button"
          >
            {showConfirmation ? (
              <EyeOff aria-hidden="true" className="size-4" />
            ) : (
              <Eye aria-hidden="true" className="size-4" />
            )}
          </button>
        }
        error={errors.confirmPassword?.message}
        id="confirmPassword"
        label="Confirm password"
        placeholder="Re-enter your password"
        type={showConfirmation ? 'text' : 'password'}
        {...register('confirmPassword')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          autoComplete="tel"
          error={errors.phone?.message}
          id="phone"
          label="Phone number"
          placeholder="+919876543210"
          type="tel"
          {...register('phone')}
        />
        <Input
          error={errors.age?.message}
          id="age"
          label="Age"
          max={120}
          min={1}
          placeholder="Age in years"
          type="number"
          {...register('age', { valueAsNumber: true })}
        />
      </div>
      <Input
        autoComplete="off"
        error={errors.bloodGroup?.message}
        id="bloodGroup"
        label="Blood group"
        placeholder="For example, O+"
        {...register('bloodGroup')}
      />
      <Button
        className="mt-1 min-h-12 w-full"
        disabled={isSubmitting || isLoading}
        type="submit"
      >
        {isSubmitting || isLoading ? 'Creating account…' : 'Create patient account'}
      </Button>
      <p className="text-center text-sm text-slate-600">
        Already registered?{' '}
        <Link
          className="font-semibold text-brand-800 underline-offset-4 hover:underline"
          to="/login"
        >
          Sign in
        </Link>
      </p>
      <p className="text-center text-xs text-slate-500">
        Public registration is available for patients only.
      </p>
    </form>
  )
}
