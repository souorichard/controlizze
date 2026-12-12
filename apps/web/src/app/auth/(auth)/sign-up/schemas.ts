import z from 'zod/v3'

export const signUpSchema = z
  .object({
    name: z
      .string({ message: 'Enter your name' })
      .min(1, 'Enter your name')
      .min(3, 'Name must be at least 3 characters'),
    email: z
      .string({
        required_error: 'Enter your email address',
        invalid_type_error: 'Enter a valid email address',
      })
      .min(1, 'Enter your email address')
      .email('Enter a valid email address'),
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

export type SignUpData = z.infer<typeof signUpSchema>
