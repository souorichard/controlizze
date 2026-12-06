import { metricsApi } from './metrics-api'

interface GetPendingTransactionsMetricsRequest {
  org: string
  signal?: AbortSignal
}

export interface GetPendingTransactionsMetricsResponse {
  amount: number
  count: number
}

export function getPendingTransactionsMetrics({
  org,
  signal,
}: GetPendingTransactionsMetricsRequest) {
  return metricsApi.get(`/orgs/${org}/metrics/pending-transactions`, {
    signal,
  })
}
