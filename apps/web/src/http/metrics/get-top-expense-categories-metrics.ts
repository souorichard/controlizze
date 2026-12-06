import { metricsApi } from './metrics-api'

interface GetTopExpenseCategoriesMetricsRequest {
  org: string
  signal?: AbortSignal
}

export interface GetTopExpenseCategoriesMetricsResponse {
  categories: {
    category: string
    color: string
    amount: number
    percentage: number
  }[]
  totalAmount: number
}

export function getTopExpenseCategoriesMetrics({
  org,
  signal,
}: GetTopExpenseCategoriesMetricsRequest) {
  return metricsApi.get(`/orgs/${org}/metrics/top-expense-categories`, {
    signal,
  })
}
