import { ArrowRight, Pill } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Card } from '../../../components/ui'
import { formatAppointmentDate } from '../../../utils/formatDate'
import type { PatientPrescription } from '../types/prescriptionTypes'

export function PrescriptionCard({
  prescription,
}: {
  prescription: PatientPrescription
}) {
  const medicineCount = prescription.items.length

  return (
    <Card
      action={
        <Badge tone="brand">
          {medicineCount} {medicineCount === 1 ? 'medicine' : 'medicines'}
        </Badge>
      }
      description={`${prescription.doctorName} · ${formatAppointmentDate(prescription.appointmentDate)}`}
      title={prescription.diagnosis}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2 text-sm text-slate-600">
          <Pill aria-hidden="true" className="size-4 shrink-0 text-brand-700" />
          <span className="break-words">
            Appointment #{prescription.appointmentId}
          </span>
        </div>
        <Link
          className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-brand-800 hover:bg-brand-50"
          to={`/patient/prescriptions/${prescription.prescriptionId}`}
        >
          View details
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </Card>
  )
}
