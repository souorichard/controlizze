import z from 'zod/v3'

export const forgotPasswordSchema = z.object({
  email: z
    .string({
      required_error: 'Enter your email address',
      invalid_type_error: 'Enter a valid email address',
    })
    .min(1, 'Enter your email address')
    .email('Enter a valid email address'),
})

export type ForgotPasswordData = z.infer<typeof forgotPasswordSchema>
