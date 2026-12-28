import type { PrescriptionMedicine } from '../types/prescriptionTypes'

export function MedicineList({
  items,
}: {
  items: PrescriptionMedicine[]
}) {
  if (items.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        No medicine details were returned.
      </p>
    )
  }

  return (
    <ol className="grid min-w-0 gap-3">
      {items.map((medicine, index) => (
        <li
          className="grid min-w-0 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-[minmax(0,1fr)_auto]"
          key={`${medicine.medicineName}-${index}`}
        >
          <span className="break-words font-semibold text-slate-800">
            {medicine.medicineName}
          </span>
          <span className="break-words text-sm text-slate-600 sm:text-right">
            {medicine.dosage} · {medicine.frequency} · {medicine.durationDays}{' '}
            {medicine.durationDays === 1 ? 'day' : 'days'}
          </span>
        </li>
      ))}
    </ol>
  )
}
