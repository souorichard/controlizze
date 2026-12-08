import type { RecurrenceStatus } from '@/interfaces/recurrence'
import { api } from '../api-client'

interface UpdateRecurrenceStatusRequest {
  org: string
  recurrenceId: string
  status: RecurrenceStatus
}

export async function updateRecurrenceStatus({
  org,
  recurrenceId,
  status,
}: UpdateRecurrenceStatusRequest): Promise<void> {
  await api.patch(`orgs/${org}/recurrences/${recurrenceId}/status`, {
    json: {
      status,
    },
  })
}
