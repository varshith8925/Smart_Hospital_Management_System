import { ArrowRight, Building2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Department } from '../types/departmentTypes'

export function DepartmentCard({ department }: { department: Department }) {
  return (
    <article className="flex min-w-0 flex-col rounded-card border border-slate-200/90 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md">
      <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-700">
        <Building2 aria-hidden="true" className="size-5" />
      </span>
      <h2 className="mt-4 text-base font-semibold text-navy-950">
        {department.name}
      </h2>
      <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">
        {department.description}
      </p>
      <Link
        aria-label={`View doctors in ${department.name}`}
        className="mt-5 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-brand-800 hover:text-brand-950 focus-visible:outline"
        to={`/patient/doctors?departmentId=${department.id}`}
      >
        View doctors
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </article>
  )
}
