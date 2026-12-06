import { metricsApi } from './metrics-api'

interface GetTransactionsBalanceAmountMetricsRequest {
  org: string
  signal?: AbortSignal
}

export interface GetTransactionsBalanceAmountMetricsResponse {
  amount: number
  diffFromLastMonth: number | null
}

export function getTransactionsBalanceAmountMetrics({
  org,
  signal,
}: GetTransactionsBalanceAmountMetricsRequest) {
  return metricsApi.get(`/orgs/${org}/metrics/transactions-balance`, {
    signal,
  })
}
