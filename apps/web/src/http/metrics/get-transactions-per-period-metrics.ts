import { api } from '../api-client'

interface GetTransactionsPerMonthMetricsRequest {
  org: string
  months?: string
}

interface GetTransactionsPerMonthMetricsResponse {
  transactions: {
    date: string
    expenses: number
    incomes: number
  }[]
}

export async function getTransactionsPerMonthMetrics({
  org,
  months,
}: GetTransactionsPerMonthMetricsRequest) {
  const response = await api
    .get(`orgs/${org}/metrics/transactions-per-month`, {
      searchParams: {
        months,
      },
      next: {
        tags: [`${org}/metrics/transactions-per-month`],
      },
    })
    .json<GetTransactionsPerMonthMetricsResponse>()

  return response
}
