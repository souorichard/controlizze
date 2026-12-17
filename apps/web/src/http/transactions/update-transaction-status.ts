import type { TransactionStatus } from '@/interfaces/transaction'
import { api } from '../api-client'

interface UpdateTransactionStatusRequest {
  org: string
  transactionId: string
  status: TransactionStatus
}

export async function updateTransactionStatus({
  org,
  transactionId,
  status,
}: UpdateTransactionStatusRequest): Promise<void> {
  await api.patch(`orgs/${org}/transactions/${transactionId}/status`, {
    json: { status },
  })
}
