import z from 'zod/v3'
import {
  transactionStatusSchema,
  transactionTypeSchema,
} from '@/interfaces/transaction'

export const transactionSchema = z.object({
  title: z.string({ message: 'Enter a title' }).min(1, 'Enter a title'),
  description: z.string({ message: 'Enter a valid description' }).optional(),
  type: z.enum(transactionTypeSchema.options, {
    errorMap: () => ({ message: 'Select a type' }),
  }),
  category: z
    .string({ message: 'Select a category' })
    .uuid('Select a category'),
  amount: z
    .number({
      required_error: 'Enter an amount',
      invalid_type_error: 'Enter a valid amount',
    })
    .min(0.01, 'Amount must be at least R$ 0,01'),
  status: z.enum(transactionStatusSchema.options, {
    errorMap: () => ({ message: 'Select a status' }),
  }),
  transactionDate: z
    .string({ message: 'Select a transaction date' })
    .min(1, 'Select a transaction date'),
})

export type TransactionData = z.infer<typeof transactionSchema>
