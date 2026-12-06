import { metricsApi } from './metrics-api'

interface GetTransactionsPerMonthMetricsRequest {
  org: string
  signal?: AbortSignal
  months?: string
}

export interface GetTransactionsPerMonthMetricsResponse {
  transactions: {
    date: string
    expenses: number
    incomes: number
  }[]
}

export function getTransactionsPerMonthMetrics({
  org,
  signal,
  months,
}: GetTransactionsPerMonthMetricsRequest) {
  return metricsApi.get(`orgs/${org}/metrics/transactions-per-month`, {
    searchParams: {
      months,
    },
    signal,
  })
}
