import { api } from '../api-client'

interface GetMonthlyBalanceMetricsRequest {
  org: string
  months?: string
}

interface GetMonthlyBalanceMetricsResponse {
  balances: {
    date: string
    amount: number
  }[]
}

export async function getMonthlyBalanceMetrics({
  org,
  months,
}: GetMonthlyBalanceMetricsRequest) {
  const response = await api
    .get(`orgs/${org}/metrics/monthly-balance`, {
      searchParams: {
        months,
      },
      next: {
        tags: [`${org}/metrics/monthly-balance`],
      },
    })
    .json<GetMonthlyBalanceMetricsResponse>()

  return response
}
