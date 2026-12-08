'use server'

import { deleteRecurrence } from '@/http/recurrences/delete-recurrence'
import { getRecurrences } from '@/http/recurrences/get-recurrences'
import { updateRecurrenceStatus } from '@/http/recurrences/update-recurrence-status'
import type { ActionResponse } from '@/interfaces/action'
import type { RecurrenceStatus } from '@/interfaces/recurrence'
import type { RecurrenceFilters } from '@/interfaces/recurrence-filters'
import { actionError } from '@/utils/action-error'

export async function getRecurrencesAction(
  org: string,
  {
    page,
    perPage,
    title,
    type,
    category,
    status,
    frequency,
  }: RecurrenceFilters,
) {
  const { recurrences, meta } = await getRecurrences({
    org,
    filters: {
      page: page === undefined ? undefined : Number(page),
      perPage: perPage === undefined ? undefined : Number(perPage),
      title,
      type,
      categorySlug: category,
      status,
      frequency,
    },
  })

  return {
    recurrences,
    meta,
  }
}

export async function updateRecurrenceStatusAction(
  org: string,
  recurrenceId: string,
  status: RecurrenceStatus,
): Promise<ActionResponse> {
  try {
    await updateRecurrenceStatus({
      org,
      recurrenceId,
      status,
    })
  } catch (error) {
    return await actionError(error)
  }

  return {
    success: true,
    message: 'Successfully updated recurrence status',
  }
}

export async function deleteRecurrenceAction(
  org: string,
  recurrenceId: string,
): Promise<ActionResponse> {
  try {
    await deleteRecurrence({
      org,
      recurrenceId,
    })
  } catch (error) {
    return await actionError(error)
  }

  return {
    success: true,
    message: 'Successfully deleted recurrence',
  }
}
