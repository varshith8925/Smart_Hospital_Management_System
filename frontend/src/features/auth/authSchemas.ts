import { z } from 'zod'

export const loginSchema = z.object({
  email: z.email('Enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
  rememberMe: z.boolean(),
})

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter your full name.'),
    email: z.email('Enter a valid email address.'),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string().min(1, 'Confirm your password.'),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[1-9]\d{6,14}$/, 'Enter a valid phone number.'),
    age: z
      .number()
      .int('Enter your age in whole years.')
      .min(1, 'Age must be at least 1.')
      .max(120, 'Enter an age of 120 or below.'),
    bloodGroup: z.string().trim().min(1, 'Enter your blood group.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  })

export type LoginFormValues = z.infer<typeof loginSchema>
export type RegisterFormValues = z.infer<typeof registerSchema>
