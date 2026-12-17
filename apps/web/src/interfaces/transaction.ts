import { z } from 'zod/v3'

export const transactionTypeSchema = z.enum(['expense', 'income'])
export const transactionStatusSchema = z.enum(['pending', 'paid', 'canceled'])

export type TransactionType = z.infer<typeof transactionTypeSchema>
export type TransactionStatus = z.infer<typeof transactionStatusSchema>

export interface Transaction {
  id: string
  title: string
  description: string | null
  type: TransactionType
  category: {
    id: string
    name: string
    color: string
  } | null
  amount: number
  status: TransactionStatus
  transactionDate: string
  owner: {
    id: string
    name: string | null
    avatarUrl: string | null
  } | null
  createdAt: string
}
