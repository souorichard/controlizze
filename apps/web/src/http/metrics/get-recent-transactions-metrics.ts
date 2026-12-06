import type { Transaction } from '@/interfaces/transaction'
import { metricsApi } from './metrics-api'

interface GetRecentTransactionsMetricsRequest {
  org: string
  signal?: AbortSignal
  limit?: string
}

export interface GetRecentTransactionsMetricsResponse {
  transactions: Transaction[]
}

export function getRecentTransactionsMetrics({
  org,
  signal,
  limit,
}: GetRecentTransactionsMetricsRequest) {
  return metricsApi.get(`orgs/${org}/metrics/recent-transactions`, {
    searchParams: {
      limit,
    },
    signal,
  })
}
