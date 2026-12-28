import {
  Activity,
  ArrowRight,
  Building2,
  CalendarDays,
  HeartPulse,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { ThemeToggle } from '../components/common/ThemeToggle'

const workspaces = [
  {
    audience: 'FOR PATIENTS',
    title: 'Patient care',
    description: 'Find doctors, manage appointments, and keep care details close.',
    icon: UserRound,
  },
  {
    audience: 'FOR CLINICIANS',
    title: 'Clinical workspace',
    description: 'Review appointments, working hours, leave, and patient history.',
    icon: Stethoscope,
  },
  {
    audience: 'FOR HOSPITAL TEAMS',
    title: 'Hospital operations',
    description: 'Coordinate doctors, leave requests, and essential workflows.',
    icon: Building2,
  },
]

export function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex min-h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            aria-label="Smart Hospital home"
            className="flex min-w-0 items-center gap-3 rounded-lg focus-visible:outline"
            to="/"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-700 text-white">
              <Activity aria-hidden="true" className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold tracking-tight text-navy-950">
                Smart Hospital
              </span>
              <span className="hidden text-xs text-slate-500 sm:block">
                Care coordination platform
              </span>
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-7 md:flex">
            <a
              className="text-sm font-medium text-slate-600 transition hover:text-brand-800"
              href="#workspaces"
            >
              Workspaces
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <Link
              className="hidden min-h-10 items-center rounded-xl px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline sm:inline-flex"
              to="/login"
            >
              Sign in
            </Link>
            <Link
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand-700 px-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800 focus-visible:outline sm:px-4"
              to="/register"
            >
              <span className="hidden sm:inline">Create patient account</span>
              <span className="sm:hidden">Register</span>
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="bg-gradient-to-br from-brand-50 via-slate-50 to-slate-50">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-16 md:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8 lg:py-20">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-brand-800">
                <span aria-hidden="true" className="size-2 rounded-full bg-brand-500" />
                Smart Hospital Management
              </p>
              <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight text-navy-950 sm:text-5xl">
                Healthcare, working as one.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
                A secure, role-based workspace for patients, clinicians, and
                hospital teams to manage their part of the care journey.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-700 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800 focus-visible:outline"
                  to="/login"
                >
                  Sign in to continue
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
                <Link
                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:border-brand-300 hover:text-brand-800 focus-visible:outline"
                  to="/register"
                >
                  Patient registration
                </Link>
              </div>
              <p className="mt-4 flex items-center gap-2 text-sm text-slate-500">
                <ShieldCheck aria-hidden="true" className="size-4 shrink-0 text-brand-700" />
                Your account role determines the workspace you can access.
              </p>
            </div>

            <div
              aria-label="Modern hospital care"
              className="relative hidden min-h-[440px] md:block"
              role="group"
            >
              <div className="absolute inset-y-2 left-10 right-0 overflow-hidden rounded-[2rem] border border-white/70 bg-slate-200 shadow-2xl">
                <img
                  alt="Doctor consulting a patient in a modern hospital"
                  className="h-full w-full object-cover"
                  src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1200&q=88"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/70 via-transparent to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 text-white">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-100">
                    Connected care
                  </p>
                  <p className="mt-1 text-xl font-semibold">
                    Better coordination. Better outcomes.
                  </p>
                </div>
              </div>
              <div className="absolute left-0 top-8 w-52 rounded-2xl border border-white/80 bg-white/95 p-4 shadow-xl backdrop-blur">
                <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-700">
                  <CalendarDays aria-hidden="true" className="size-4" />
                </span>
                <p className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Appointments
                </p>
                <p className="mt-1 text-sm font-bold text-navy-950">
                  Easy to schedule
                </p>
              </div>
              <div className="absolute bottom-10 right-[-12px] w-56 rounded-2xl border border-white/80 bg-white/95 p-4 shadow-xl backdrop-blur">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700">
                    <HeartPulse aria-hidden="true" className="size-5" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
                      Patient care
                    </p>
                    <p className="mt-1 text-sm font-bold text-navy-950">
                      Care in one place
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="workspaces-heading"
          className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8"
          id="workspaces"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">
                Role-based access
              </p>
              <h2
                className="mt-2 text-2xl font-semibold tracking-tight text-navy-950 sm:text-3xl"
                id="workspaces-heading"
              >
                One platform. Three workspaces.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-slate-600">
              Sign in with your hospital account. Access is assigned by your
              account role.
            </p>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {workspaces.map(({ audience, title, description, icon: Icon }) => (
              <article
                className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-200 hover:shadow-card sm:p-6"
                key={title}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-800">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <span className="text-[10px] font-bold tracking-[0.12em] text-slate-400">
                    {audience}
                  </span>
                </div>
                <h3 className="mt-5 text-base font-semibold text-navy-950">
                  {title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">
                  {description}
                </p>
                <Link
                  className="mt-5 inline-flex min-h-10 items-center gap-2 self-start text-sm font-semibold text-brand-800 focus-visible:outline"
                  to="/login"
                >
                  Sign in
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>Smart Hospital Management System</span>
          <span>Secure access for patients, clinicians, and hospital teams</span>
        </div>
      </footer>
    </div>
  )
}
