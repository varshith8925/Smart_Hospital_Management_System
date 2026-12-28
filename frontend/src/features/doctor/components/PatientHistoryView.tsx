import { Badge, Card, EmptyState } from '../../../components/ui'
import { PrescriptionDetails } from '../../prescriptions/components/PrescriptionDetails'
import type { PatientMedicalHistory } from '../types/patientHistoryTypes'

export function PatientHistoryView({
  history,
}: {
  history: PatientMedicalHistory
}) {
  return (
    <div className="grid gap-5">
      <Card description={`Patient ID ${history.patientId}`} title={history.patientName}>
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-slate-500">Age</dt>
            <dd className="mt-1 font-medium text-slate-800">{history.age}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Blood group</dt>
            <dd className="mt-1">
              <Badge tone="brand">{history.bloodGroup}</Badge>
            </dd>
          </div>
        </dl>
      </Card>
      {history.pastPrescriptions.length === 0 ? (
        <EmptyState
          description="No past prescriptions were returned for this patient."
          title="No prescription history"
        />
      ) : (
        <section className="grid gap-4">
          <header>
            <h2 className="text-lg font-semibold text-navy-950">
              Past prescriptions
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Prescription records returned by the hospital.
            </p>
          </header>
          {history.pastPrescriptions.map((prescription) => (
            <PrescriptionDetails
              key={prescription.prescriptionId}
              prescription={prescription}
            />
          ))}
        </section>
      )}
    </div>
  )
}
