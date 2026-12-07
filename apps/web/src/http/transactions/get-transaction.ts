import type { Transaction } from '@/interfaces/transaction'
import { api } from '../api-client'

interface GetTransactionRequest {
  org: string
  transactionId: string
}

interface GetTransactionResponse {
  transaction: Transaction
}

export async function getTransaction({
  org,
  transactionId,
}: GetTransactionRequest) {
  const response = await api
    .get(`orgs/${org}/transactions/${transactionId}`, {
      next: {
        tags: [`${org}/transactions/${transactionId}`],
      },
    })
    .json<GetTransactionResponse>()

  return response
}
