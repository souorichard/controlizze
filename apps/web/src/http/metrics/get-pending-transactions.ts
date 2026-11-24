import { api } from '../api-client'

interface GetPendingTransactionsMetricsRequest {
  org: string
}

interface GetPendingTransactionsMetricsResponse {
  amount: number
  count: number
}

export async function getPendingTransactionsMetrics({
  org,
}: GetPendingTransactionsMetricsRequest): Promise<GetPendingTransactionsMetricsResponse> {
  const response = await api
    .get(`/orgs/${org}/metrics/pending-transactions`, {
      next: {
        tags: [`${org}/metrics/pending-transactions`],
      },
    })
    .json<GetPendingTransactionsMetricsResponse>()

  return response
}
