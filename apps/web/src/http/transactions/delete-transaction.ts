import { api } from '../api-client'

interface DeleteTransactionRequest {
  org: string
  transactionId: string
}

export async function deleteTransaction({
  org,
  transactionId,
}: DeleteTransactionRequest): Promise<void> {
  await api.delete(`orgs/${org}/transactions/${transactionId}`)
}
