import type {
  TransactionStatus,
  TransactionType,
} from '@/interfaces/transaction'
import { api } from '../api-client'

interface CreateTransactionRequest {
  org: string
  title: string
  description?: string
  type: TransactionType
  categoryId: string
  amount: number
  status: TransactionStatus
  transactionDate: string
}

interface CreateTransactionResponse {
  transactionId: string
}

export async function createTransaction({
  org,
  title,
  description,
  type,
  categoryId,
  amount,
  status,
  transactionDate,
}: CreateTransactionRequest): Promise<CreateTransactionResponse> {
  return api
    .post(`orgs/${org}/transactions`, {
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
    .json<CreateTransactionResponse>()
}
