import type {
  RecurrenceFrequency,
  RecurrenceStatus,
  RecurrenceType,
} from '@/interfaces/recurrence'
import { api } from '../api-client'

interface CreateRecurrenceRequest {
  org: string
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

interface CreateRecurrenceResponse {
  recurrenceId: string
}

export async function createRecurrence({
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
}: CreateRecurrenceRequest): Promise<CreateRecurrenceResponse> {
  return api
    .post(`orgs/${org}/recurrences`, {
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
        endDate: endDate?.trim() ? endDate : undefined,
      },
    })
    .json<CreateRecurrenceResponse>()
}
