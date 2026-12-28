import { AlertCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { Button } from '../../../components/ui'
import { selectAuthError, retryAuthInitialization, initializeAuth } from '../authSlice'

export function AuthRestoreErrorScreen() {
  const dispatch = useAppDispatch()
  const error = useAppSelector(selectAuthError)

  const retry = () => {
    dispatch(retryAuthInitialization())
    void dispatch(initializeAuth())
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4 py-10">
      <section
        aria-labelledby="session-restore-title"
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-card sm:p-8"
      >
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-amber-50 text-amber-700">
          <AlertCircle aria-hidden="true" className="size-6" />
        </span>
        <h1
          className="mt-4 text-xl font-semibold tracking-tight text-navy-950"
          id="session-restore-title"
        >
          We could not verify your session
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          {error?.message ??
            'The hospital service is temporarily unavailable. Try again or sign in.'}
        </p>
        <div className="mt-6 grid gap-3">
          <Button onClick={retry}>Try again</Button>
          <Link
            className="inline-flex min-h-10 items-center justify-center rounded-xl px-4 text-sm font-medium text-brand-800 hover:bg-brand-50"
            to="/login"
          >
            Continue to sign in
          </Link>
        </div>
      </section>
    </main>
  )
}
