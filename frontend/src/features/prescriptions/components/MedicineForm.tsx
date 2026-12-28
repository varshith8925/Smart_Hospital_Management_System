import { Trash2 } from 'lucide-react'
import type { FieldError, UseFormRegister } from 'react-hook-form'
import { Button, Card, Input } from '../../../components/ui'
import type { PrescriptionFormInput } from '../types/prescriptionSchemas'

interface MedicineFormErrors {
  medicineName?: FieldError
  dosage?: FieldError
  frequency?: FieldError
  durationDays?: FieldError
}

export function MedicineForm({
  index,
  register,
  errors,
  onRemove,
}: {
  index: number
  register: UseFormRegister<PrescriptionFormInput>
  errors?: MedicineFormErrors
  onRemove: () => void
}) {
  return (
    <Card
      action={
        <Button
          aria-label={`Remove medicine ${index + 1}`}
          className="text-red-700"
          iconOnly
          onClick={onRemove}
          type="button"
          variant="ghost"
        >
          <Trash2 aria-hidden="true" className="size-4" />
        </Button>
      }
      title={`Medicine ${index + 1}`}
    >
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <Input
          autoComplete="off"
          error={errors?.medicineName?.message}
          id={`medicine-${index}-name`}
          label="Medicine name"
          placeholder="Enter medicine name"
          {...register(`items.${index}.medicineName`)}
        />
        <Input
          autoComplete="off"
          error={errors?.dosage?.message}
          id={`medicine-${index}-dosage`}
          label="Dosage"
          placeholder="Enter dosage"
          {...register(`items.${index}.dosage`)}
        />
        <Input
          autoComplete="off"
          error={errors?.frequency?.message}
          id={`medicine-${index}-frequency`}
          label="Frequency"
          placeholder="Enter frequency"
          {...register(`items.${index}.frequency`)}
        />
        <Input
          error={errors?.durationDays?.message}
          id={`medicine-${index}-duration`}
          label="Duration (days)"
          min={1}
          placeholder="Enter number of days"
          step={1}
          type="number"
          {...register(`items.${index}.durationDays`)}
        />
      </div>
    </Card>
  )
}
