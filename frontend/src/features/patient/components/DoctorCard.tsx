import { ArrowRight, Clock3, Stethoscope } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '../../../components/ui'
import { formatCurrency } from '../../../utils/formatCurrency'
import type { Doctor } from '../types/doctorTypes'

export function DoctorCard({ doctor }: { doctor: Doctor }) {
  return (
    <article className="flex min-w-0 flex-col rounded-card border border-slate-200/90 bg-white p-5 shadow-card transition hover:border-brand-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
          <Stethoscope aria-hidden="true" className="size-5" />
        </span>
        <Badge tone={doctor.active ? 'success' : 'neutral'}>
          {doctor.active ? 'Active' : 'Inactive'}
        </Badge>
      </div>
      <h2 className="mt-4 break-words text-base font-semibold text-navy-950">
        {doctor.name}
      </h2>
      <p className="mt-1 text-sm font-medium text-brand-800">
        {doctor.departmentName}
      </p>
      <p className="mt-2 min-h-10 text-sm leading-5 text-slate-600">
        {doctor.specialization}
      </p>
      <div className="mt-4 grid gap-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
        <p className="font-semibold text-slate-800">
          {formatCurrency(doctor.consultationFee)}
          <span className="font-normal text-slate-500"> consultation fee</span>
        </p>
        <p className="flex items-center gap-2">
          <Clock3 aria-hidden="true" className="size-4 text-slate-400" />
          {doctor.slotDurationMins} minute slots
        </p>
      </div>
      <Link
        className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-800 focus-visible:outline"
        to={`/patient/doctors/${doctor.doctorId}`}
      >
        {doctor.active ? 'View availability' : 'View doctor'}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </article>
  )
}
