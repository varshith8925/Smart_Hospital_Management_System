import { Clock3, CreditCard, Stethoscope } from 'lucide-react'
import { Badge, Card } from '../../../components/ui'
import { formatCurrency } from '../../../utils/formatCurrency'
import type { Doctor } from '../types/doctorTypes'

export function DoctorProfile({ doctor }: { doctor: Doctor }) {
  return (
    <Card className="h-full" title="Doctor information">
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
          <Stethoscope aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 className="break-words text-lg font-semibold text-navy-950">
            {doctor.name}
          </h2>
          <p className="mt-1 text-sm font-medium text-brand-800">
            {doctor.departmentName}
          </p>
          <Badge tone={doctor.active ? 'success' : 'neutral'}>
            {doctor.active ? 'Active' : 'Inactive'}
          </Badge>
        </div>
      </div>
      <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-slate-500">Specialization</dt>
          <dd className="mt-1 font-medium text-slate-800">
            {doctor.specialization}
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5 text-slate-500">
            <CreditCard aria-hidden="true" className="size-4" />
            Consultation fee
          </dt>
          <dd className="mt-1 font-medium text-slate-800">
            {formatCurrency(doctor.consultationFee)}
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5 text-slate-500">
            <Clock3 aria-hidden="true" className="size-4" />
            Appointment slot
          </dt>
          <dd className="mt-1 font-medium text-slate-800">
            {doctor.slotDurationMins} minutes
          </dd>
        </div>
      </dl>
    </Card>
  )
}
