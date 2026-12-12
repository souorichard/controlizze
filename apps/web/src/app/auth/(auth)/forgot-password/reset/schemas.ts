import z from 'zod/v3'

export const resetPasswordSchema = z
  .object({
    password: z
      .string({ message: 'Enter your password' })
      .min(1, 'Enter your password')
      .min(8, 'Password must be at least 8 characters'),
    confirmPassword: z
      .string({ message: 'Confirm your password' })
      .min(1, 'Confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export type ResetPasswordData = z.infer<typeof resetPasswordSchema>
