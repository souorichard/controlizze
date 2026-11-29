import { api } from '../api-client'

interface GetTopExpenseCategoriesMetricsRequest {
  org: string
}

interface GetTopExpenseCategoriesMetricsResponse {
  categories: {
    category: string
    color: string
    amount: number
    percentage: number
  }[]
  totalAmount: number
}

export async function getTopExpenseCategoriesMetrics({
  org,
}: GetTopExpenseCategoriesMetricsRequest): Promise<GetTopExpenseCategoriesMetricsResponse> {
  const response = await api
    .get(`/orgs/${org}/metrics/top-expense-categories`, {
      next: {
        tags: [`${org}/metrics/top-expense-categories`],
      },
    })
    .json<GetTopExpenseCategoriesMetricsResponse>()

  return response
}
