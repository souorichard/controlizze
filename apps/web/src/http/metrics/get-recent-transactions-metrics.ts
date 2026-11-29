import type { Transaction } from '@/interfaces/transaction'
import { api } from '../api-client'

type RecentTransaction = Omit<
  Transaction,
  'owner' | 'createdAt' | 'description' | 'category'
> & {
  description: Transaction['description'] | null
  category: Transaction['category'] | null
}

interface GetRecentTransactionsMetricsRequest {
  org: string
  limit?: string
}

interface GetRecentTransactionsMetricsResponse {
  transactions: RecentTransaction[]
}

export async function getRecentTransactionsMetrics({
  org,
  limit,
}: GetRecentTransactionsMetricsRequest) {
  const response = await api
    .get(`orgs/${org}/metrics/recent-transactions`, {
      searchParams: {
        limit,
      },
      next: {
        tags: [`${org}/metrics/recent-transactions`],
      },
    })
    .json<GetRecentTransactionsMetricsResponse>()

  return response
}
