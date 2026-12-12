import type { Recurrence } from '@/interfaces/recurrence'
import { api } from '../api-client'

interface GetRecurrenceRequest {
  org: string
  recurrenceId: string
}

interface GetRecurrenceResponse {
  recurrence: Recurrence
}

export async function getRecurrence({
  org,
  recurrenceId,
}: GetRecurrenceRequest) {
  const response = await api
    .get(`orgs/${org}/recurrences/${recurrenceId}`, {
      next: {
        tags: [`${org}/recurrences`],
      },
    })
    .json<GetRecurrenceResponse>()

  return response
}
