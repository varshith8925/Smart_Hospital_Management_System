import type { DoctorSlot } from '../types/availabilityTypes'

interface SlotSelectorProps {
  slots: DoctorSlot[]
  selectedSlot: string | null
  onSelect: (slot: DoctorSlot) => void
}

function slotKey(slot: DoctorSlot): string {
  return `${slot.startTime}-${slot.endTime}`
}

export function SlotSelector({
  slots,
  selectedSlot,
  onSelect,
}: SlotSelectorProps) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {slots.map((slot) => {
        const key = slotKey(slot)
        const selected = key === selectedSlot
        return (
          <button
            aria-pressed={selected}
            className={`min-h-16 rounded-xl border px-3 py-2 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed ${
              !slot.available
                ? 'border-slate-100 bg-slate-50 text-slate-400'
                : selected
                  ? 'border-brand-700 bg-brand-50 text-brand-900 ring-1 ring-brand-700'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-brand-300 hover:bg-brand-50/50'
            }`}
            disabled={!slot.available}
            key={key}
            onClick={() => onSelect(slot)}
            type="button"
          >
            <span className="block text-sm font-semibold">
              {slot.startTime} – {slot.endTime}
            </span>
            <span className="mt-1 block text-xs">
              {selected ? 'Selected' : slot.available ? 'Available' : 'Unavailable'}
            </span>
          </button>
        )
      })}
    </div>
  )
}
