import { z } from 'zod/v3'
import {
  transactionStatusSchema,
  transactionTypeSchema,
} from '@/interfaces/transaction'

export const upsertTransactionSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  type: transactionTypeSchema,
  category: z.string(),
  amount: z.string(),
  status: transactionStatusSchema,
  transactionDate: z.string(),
})

export type UpsertTransactionFormData = z.infer<typeof upsertTransactionSchema>
