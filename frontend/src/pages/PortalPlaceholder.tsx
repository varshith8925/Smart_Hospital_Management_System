import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

interface PortalPlaceholderProps {
  title: string
  description?: string
  action?: { label: string; to: string }
}

export function PortalPlaceholder({
  title,
  description,
  action,
}: PortalPlaceholderProps) {
  return (
    <div className="grid gap-6">
      <div>
        <p className="text-sm font-semibold text-brand-700">WORKSPACE</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-navy-950 sm:text-3xl">
          {title}
        </h2>
      </div>
      <section className="rounded-card border border-slate-200/90 bg-white shadow-card">
        <div className="flex min-h-56 flex-col items-center justify-center px-5 py-10 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-brand-50 text-brand-700">
            <span aria-hidden="true" className="size-2 rounded-full bg-brand-600" />
          </span>
          <h3 className="mt-4 font-semibold text-slate-800">
            This page is ready for future features
          </h3>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
            {description ??
              'This section is not currently available in the frontend. No placeholder records are shown.'}
          </p>
          {action ? (
            <Link
              className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800 focus-visible:outline"
              to={action.to}
            >
              {action.label}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          ) : null}
        </div>
      </section>
    </div>
  )
}
