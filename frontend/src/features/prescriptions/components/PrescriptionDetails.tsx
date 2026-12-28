import { Card } from '../../../components/ui'
import { formatAppointmentDate } from '../../../utils/formatDate'
import type { PrescriptionRecord } from '../types/prescriptionTypes'
import { MedicineList } from './MedicineList'

export function PrescriptionDetails({
  prescription,
}: {
  prescription: PrescriptionRecord
}) {
  const appointmentId =
    'appointmentId' in prescription &&
    typeof prescription.appointmentId === 'number'
      ? prescription.appointmentId
      : null

  return (
    <Card
      description={`Prescription #${prescription.prescriptionId} · ${formatAppointmentDate(prescription.appointmentDate)}`}
      title={prescription.diagnosis}
    >
      <div className="grid min-w-0 gap-6">
        <dl className="grid min-w-0 gap-4 sm:grid-cols-2">
          {appointmentId !== null ? (
            <div className="min-w-0">
              <dt className="text-sm text-slate-500">Appointment ID</dt>
              <dd className="mt-1 break-words font-medium text-slate-800">
                {appointmentId}
              </dd>
            </div>
          ) : null}
          <div className="min-w-0">
            <dt className="text-sm text-slate-500">Appointment date</dt>
            <dd className="mt-1 break-words font-medium text-slate-800">
              {formatAppointmentDate(prescription.appointmentDate)}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-sm text-slate-500">Doctor</dt>
            <dd className="mt-1 break-words font-medium text-slate-800">
              {prescription.doctorName}
            </dd>
          </div>
        </dl>
        <section className="min-w-0">
          <h3 className="text-sm font-semibold text-navy-950">Doctor notes</h3>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
            {prescription.notes || 'No notes were provided.'}
          </p>
        </section>
        <section className="min-w-0">
          <h3 className="mb-3 text-sm font-semibold text-navy-950">
            Medicines ({prescription.items.length})
          </h3>
          <MedicineList items={prescription.items} />
        </section>
      </div>
    </Card>
  )
}
