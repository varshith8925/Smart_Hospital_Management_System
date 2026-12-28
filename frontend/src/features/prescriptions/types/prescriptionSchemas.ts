import { z } from 'zod'
import type { CreateDoctorPrescriptionRequest } from './prescriptionTypes'

const positiveIntegerString = z
  .string()
  .trim()
  .regex(/^[1-9]\d*$/, 'Enter a positive whole number.')
  .refine((value) => Number.isSafeInteger(Number(value)), 'Enter a valid whole number.')

const medicineSchema = z.object({
  medicineName: z.string().trim().min(1, 'Enter a medicine name.'),
  dosage: z.string().trim().min(1, 'Enter the dosage.'),
  frequency: z.string().trim().min(1, 'Enter the frequency.'),
  durationDays: positiveIntegerString,
})

const appointmentIdSchema = z
  .string()
  .min(1, 'Select an appointment.')
  .pipe(positiveIntegerString)

export const prescriptionFormSchema = z
  .object({
    appointmentId: appointmentIdSchema,
    diagnosis: z.string().trim().min(1, 'Enter a diagnosis.'),
    notes: z.string(),
    items: z.array(medicineSchema).min(1, 'Add at least one medicine.'),
  })
  .transform(
    (values): CreateDoctorPrescriptionRequest => ({
      appointmentId: Number(values.appointmentId),
      diagnosis: values.diagnosis,
      notes: values.notes.trim(),
      items: values.items.map((item) => ({
        ...item,
        durationDays: Number(item.durationDays),
      })),
    }),
  )

export type PrescriptionFormInput = z.input<typeof prescriptionFormSchema>
