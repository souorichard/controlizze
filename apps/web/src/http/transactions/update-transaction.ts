import type {
  TransactionStatus,
  TransactionType,
} from '@/interfaces/transaction'
import { api } from '../api-client'

interface UpdateTransactionRequest {
  org: string
  transactionId: string
  title: string
  description?: string
  type: TransactionType
  categoryId: string
  amount: number
  status: TransactionStatus
  transactionDate: string
}

export async function updateTransaction({
  org,
  transactionId,
  title,
  description,
  type,
  categoryId,
  amount,
  status,
  transactionDate,
}: UpdateTransactionRequest): Promise<void> {
  await api.put(`orgs/${org}/transactions/${transactionId}`, {
    json: {
      title,
      description,
      type,
      categoryId,
      amount,
      status,
      transactionDate,
    },
  })
}
