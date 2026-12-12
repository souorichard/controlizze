import z from 'zod/v3'

export const signInSchema = z.object({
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
})

export type SignInData = z.infer<typeof signInSchema>
