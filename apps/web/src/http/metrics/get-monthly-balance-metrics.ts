import { metricsApi } from './metrics-api'

interface GetMonthlyBalanceMetricsRequest {
  org: string
  signal?: AbortSignal
  months?: string
}

export interface GetMonthlyBalanceMetricsResponse {
  balances: {
    date: string
    amount: number
  }[]
}

export function getMonthlyBalanceMetrics({
  org,
  signal,
  months,
}: GetMonthlyBalanceMetricsRequest) {
  return metricsApi.get(`orgs/${org}/metrics/monthly-balance`, {
    searchParams: {
      months,
    },
    signal,
  })
}
