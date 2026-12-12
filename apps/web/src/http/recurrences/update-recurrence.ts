import type {
  RecurrenceFrequency,
  RecurrenceStatus,
  RecurrenceType,
} from '@/interfaces/recurrence'
import { api } from '../api-client'

interface UpdateRecurrenceRequest {
  org: string
  recurrenceId: string
  title: string
  description?: string
  type: RecurrenceType
  categoryId: string
  amount: number
  status: RecurrenceStatus
  frequency: RecurrenceFrequency
  interval: number
  startDate: string
  endDate?: string
}

export async function updateRecurrence({
  org,
  title,
  description,
  type,
  categoryId,
  amount,
  status,
  frequency,
  interval,
  startDate,
  endDate,
}: UpdateRecurrenceRequest): Promise<void> {
  await api.post(`orgs/${org}/recurrences`, {
    json: {
      title,
      description,
      type,
      categoryId,
      amount,
      status,
      frequency,
      interval,
      startDate,
      endDate,
    },
  })
}
