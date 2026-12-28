import { z } from 'zod'
import { getLocalDateString } from '../../../utils/localDate'
import type {
  CreateAdminDoctorRequest,
  RescheduleAppointmentSubmission,
} from '../types/adminTypes'

const positiveIntegerInput = z
  .string()
  .trim()
  .min(1, 'This field is required.')
  .regex(/^[1-9]\d*$/, 'Enter a positive whole number.')
  .refine(
    (value) => Number.isSafeInteger(Number(value)),
    'Enter a valid whole number.',
  )

const nonNegativeIntegerInput = z
  .string()
  .trim()
  .min(1, 'This field is required.')
  .regex(/^(0|[1-9]\d*)$/, 'Enter zero or a positive whole number.')
  .refine(
    (value) => Number.isSafeInteger(Number(value)),
    'Enter a valid whole number.',
  )

const consultationFeeInput = z
  .string()
  .trim()
  .min(1, 'Enter the consultation fee.')
  .regex(/^(?:\d+(?:\.\d*)?|\.\d+)$/, 'Enter a valid amount.')
  .refine(
    (value) => Number.isFinite(Number(value)) && Number(value) > 0,
    'Consultation fee must be greater than zero.',
  )

export const adminDoctorSchema = z
  .object({
    name: z.string().trim().min(1, "Enter the doctor's name."),
    email: z.email('Enter a valid email address.'),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[1-9]\d{6,14}$/, 'Enter a valid phone number.'),
    departmentId: positiveIntegerInput,
    specialization: z.string().trim().min(1, 'Enter a specialization.'),
    consultationFee: consultationFeeInput,
    slotDurationMins: positiveIntegerInput,
    monthlyLeaveLimit: nonNegativeIntegerInput,
  })
  .transform(
    (values): CreateAdminDoctorRequest => ({
      ...values,
      departmentId: Number(values.departmentId),
      consultationFee: Number(values.consultationFee),
      slotDurationMins: Number(values.slotDurationMins),
      monthlyLeaveLimit: Number(values.monthlyLeaveLimit),
    }),
  )

export type AdminDoctorFormInput = z.input<typeof adminDoctorSchema>

function isValidLocalDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

const rescheduleDateInput = z
  .string()
  .min(1, 'Select a new appointment date.')
  .refine(isValidLocalDate, 'Enter a valid appointment date.')
  .refine(
    (value) => value >= getLocalDateString(),
    'The new appointment date cannot be in the past.',
  )

export const rescheduleFormSchema = z
  .object({
    appointmentId: positiveIntegerInput,
    newDoctorId: positiveIntegerInput,
    newDate: rescheduleDateInput,
    newStartTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Select an available time.'),
  })
  .transform(
    (values): RescheduleAppointmentSubmission => ({
      appointmentId: Number(values.appointmentId),
      request: {
        newDoctorId: Number(values.newDoctorId),
        newDate: values.newDate,
        newStartTime: values.newStartTime,
      },
    }),
  )

export type RescheduleFormInput = z.input<typeof rescheduleFormSchema>
