import { metricsApi } from './metrics-api'

interface GetTransactionsAmountMetricsRequest {
  org: string
  signal?: AbortSignal
  type?: string
  accumulated?: string
}

export interface GetTransactionsAmountMetricsResponse {
  amount: number
  diffFromLastMonth: number | null
}

export function getTransactionsAmountMetrics({
  org,
  signal,
  type,
  accumulated,
}: GetTransactionsAmountMetricsRequest) {
  return metricsApi.get(`/orgs/${org}/metrics/transactions-amount`, {
    searchParams: {
      type,
      accumulated,
    },
    signal,
  })
}
