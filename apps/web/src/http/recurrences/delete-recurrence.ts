import { api } from '../api-client'

interface DeleteRecurrenceRequest {
  org: string
  recurrenceId: string
}

export async function deleteRecurrence({
  org,
  recurrenceId,
}: DeleteRecurrenceRequest): Promise<void> {
  await api.delete(`orgs/${org}/recurrences/${recurrenceId}`)
}
