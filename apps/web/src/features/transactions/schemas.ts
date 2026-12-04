import z from 'zod/v3'
import {
  transactionStatusSchema,
  transactionTypeSchema,
} from '@/interfaces/transaction'

export const createTransactionSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  type: transactionTypeSchema,
  category: z.string().uuid(),
  amount: z.number().min(0.01, 'Amount must be greater than 0'),
  status: transactionStatusSchema,
  transactionDate: z.string().min(1, 'Transaction date is required'),
})

export type CreateTransactionData = z.infer<typeof createTransactionSchema>
