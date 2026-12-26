import type { QueryClient } from '@tanstack/react-query'
import type { RecurrenceStatus } from '@/interfaces/recurrence'
import { invalidateAfterWrite } from './invalidate-after-write'

export function invalidateCategoryData(
  queryClient: QueryClient,
  org: string,
  operation: 'create' | 'update' | 'delete',
) {
  const categories = invalidateAfterWrite(queryClient, {
    queryKey: ['categories', org],
  })

  if (operation === 'create') return categories

  return Promise.all([
    categories,
    invalidateAfterWrite(queryClient, { queryKey: ['transactions', org] }),
    invalidateAfterWrite(queryClient, { queryKey: ['recurrences', org] }),
    invalidateAfterWrite(queryClient, {
      queryKey: ['metrics', org, 'recent-transactions'],
    }),
    invalidateAfterWrite(queryClient, {
      queryKey: ['metrics', org, 'top-expense-categories'],
    }),
  ])
}

export function invalidateTransactionData(
  queryClient: QueryClient,
  org: string,
) {
  return Promise.all([
    invalidateAfterWrite(queryClient, { queryKey: ['transactions', org] }),
    invalidateAfterWrite(queryClient, { queryKey: ['metrics', org] }),
    invalidateAfterWrite(queryClient, {
      queryKey: ['categories', org],
      predicate: ({ queryKey }) => queryKey[2] !== 'options',
    }),
  ])
}

export function invalidateRecurrenceData(
  queryClient: QueryClient,
  org: string,
  createdWithStatus?: RecurrenceStatus,
) {
  const recurrences = invalidateAfterWrite(queryClient, {
    queryKey: ['recurrences', org],
  })

  if (createdWithStatus !== 'active') return recurrences

  return Promise.all([recurrences, invalidateTransactionData(queryClient, org)])
}
