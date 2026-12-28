import { Activity, ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ThemeToggle } from '../components/common/ThemeToggle'

interface AuthPageProps {
  mode: 'login' | 'register'
  children: ReactNode
}

export function AuthPage({ mode, children }: AuthPageProps) {
  const isLogin = mode === 'login'

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-8 sm:py-10">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-6xl flex-col">
        <header className="flex items-center justify-between">
          <Link
            className="inline-flex items-center gap-2.5 rounded-lg text-sm font-bold tracking-tight text-navy-950"
            to="/"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-brand-700 text-white">
              <Activity aria-hidden="true" className="size-[18px]" />
            </span>
            Smart Hospital
          </Link>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Link
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium text-slate-600 hover:text-brand-800"
              to="/"
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">Back to home</span>
              <span className="sr-only sm:hidden">Back to home</span>
            </Link>
          </div>
        </header>
        <div className="my-auto grid items-center gap-8 py-10 md:grid-cols-[minmax(0,0.9fr)_minmax(420px,1.1fr)] md:gap-12 lg:gap-20">
          <section className="hidden md:block">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
              Secure hospital workspace
            </p>
            <h1 className="mt-5 max-w-lg text-4xl font-semibold leading-tight tracking-tight text-navy-950 lg:text-5xl">
              {isLogin
                ? 'Care that stays connected.'
                : 'Your care journey starts here.'}
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-slate-600">
              {isLogin
                ? 'Sign in to continue to your hospital workspace.'
                : 'Create a patient account to access your hospital workspace.'}
            </p>
            <div className="mt-8 h-1 w-16 rounded-full bg-brand-500" />
          </section>
          <section className="mx-auto w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-8 lg:p-10">
            <p className="text-sm font-semibold text-brand-700">
              {isLogin ? 'WELCOME BACK' : 'PATIENT REGISTRATION'}
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-navy-950 sm:text-3xl">
              {isLogin ? 'Sign in to your account' : 'Create your account'}
            </h2>
            <p className="mt-2 mb-7 text-sm leading-6 text-slate-600">
              {isLogin
                ? 'Enter your account details to continue.'
                : 'All fields are required to create a patient account.'}
            </p>
            {children}
          </section>
        </div>
      </div>
    </main>
  )
}
