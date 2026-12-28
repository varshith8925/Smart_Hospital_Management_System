import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, Mail } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate, type Location } from 'react-router-dom'
import { useAppDispatch } from '../../../app/hooks'
import { Button, Checkbox, Input } from '../../../components/ui'
import { toAuthError } from '../authErrors'
import { loginUser } from '../authSlice'
import { loginSchema, type LoginFormValues } from '../authSchemas'
import { Role } from '../../../types'

interface RedirectState {
  from?: Pick<Location, 'pathname' | 'search' | 'hash'>
}

function dashboardForRole(role: Role): string {
  switch (role) {
    case Role.PATIENT:
      return '/patient/dashboard'
    case Role.DOCTOR:
      return '/doctor/dashboard'
    case Role.ADMIN:
      return '/admin/dashboard'
  }
}

export function LoginForm() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const [showPassword, setShowPassword] = useState(false)
  const [serverMessage, setServerMessage] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  })

  const onSubmit = handleSubmit(async ({ email, password, rememberMe }) => {
    setServerMessage(null)
    clearErrors('root')
    try {
      const response = await dispatch(
        loginUser({ email, password, rememberMe }),
      ).unwrap()
      const redirectState = location.state as RedirectState | null
      const requestedPath = redirectState?.from
      const rolePrefix = `/${response.user.role.toLowerCase()}/`
      const returnTo =
        requestedPath?.pathname.startsWith(rolePrefix) &&
        !requestedPath.pathname.startsWith('//')
          ? `${requestedPath.pathname}${requestedPath.search}${requestedPath.hash}`
          : dashboardForRole(response.user.role)
      navigate(returnTo, { replace: true })
    } catch (error: unknown) {
      const authError = toAuthError(error)
      setServerMessage(authError.message)
      for (const field of ['email', 'password'] as const) {
        const message = authError.fieldErrors?.[field]
        if (message) setError(field, { type: 'server', message })
      }
      setError('root.server', { type: 'server', message: authError.message })
    }
  })

  return (
    <form className="grid gap-5" noValidate onSubmit={onSubmit}>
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
        autoComplete="email"
        endAdornment={<Mail aria-hidden="true" className="size-4 text-slate-400" />}
        error={errors.email?.message}
        id="email"
        label="Email address"
        placeholder="you@example.com"
        type="email"
        {...register('email')}
      />
      <Input
        autoComplete="current-password"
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
        id="password"
        label="Password"
        placeholder="Enter your password"
        type={showPassword ? 'text' : 'password'}
        {...register('password')}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Checkbox label="Remember me" {...register('rememberMe')} />
        <span className="text-xs text-slate-500">
          Use your registered hospital account
        </span>
      </div>
      <Button
        className="min-h-12 w-full"
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting ? 'Signing in…' : 'Sign in'}
      </Button>
      <p className="text-center text-sm text-slate-600">
        New to the hospital portal?{' '}
        <Link
          className="font-semibold text-brand-800 underline-offset-4 hover:underline"
          to="/register"
        >
          Create a patient account
        </Link>
      </p>
    </form>
  )
}
