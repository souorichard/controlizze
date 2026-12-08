import type { Recurrence } from '@/interfaces/recurrence'
import type { HttpRecurrenceFilters } from '@/interfaces/recurrence-filters'
import { api } from '../api-client'

interface GetRecurrencesRequest {
  org: string
  filters: HttpRecurrenceFilters
}

interface GetRecurrencesResponse {
  recurrences: Recurrence[]
  meta: {
    page: number
    perPage: number
    total: number
    totalPages: number
  }
}

export async function getRecurrences({ org, filters }: GetRecurrencesRequest) {
  const response = await api
    .get(`orgs/${org}/recurrences`, {
      searchParams: {
        ...filters,
      },
      next: {
        tags: [`${org}/recurrences`],
      },
    })
    .json<GetRecurrencesResponse>()

  return response
}
