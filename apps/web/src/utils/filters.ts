import type { ReadonlyURLSearchParams } from 'next/navigation'
import {
  type CategoryFilters,
  categoryNameFilterSchema,
} from '@/interfaces/category-filters'
import {
  recurrenceFrequencySchema,
  recurrenceStatusSchema,
  recurrenceTypeSchema,
} from '@/interfaces/recurrence'
import type { RecurrenceFilters } from '@/interfaces/recurrence-filters'
import { titleFilterSchema } from '@/interfaces/title-filter'
import {
  transactionStatusSchema,
  transactionTypeSchema,
} from '@/interfaces/transaction'
import type { TransactionFilters } from '@/interfaces/transaction-filters'

export function getTransactionFilters(
  searchParams: ReadonlyURLSearchParams,
): TransactionFilters {
  const page = searchParams.get('page') ?? '1'
  const perPage = searchParams.get('perPage') ?? '10'

  const title = titleFilterSchema.safeParse(searchParams.get('title') ?? '')
  const type = transactionTypeSchema.safeParse(
    searchParams.get('type')?.toLowerCase(),
  )
  const status = transactionStatusSchema.safeParse(
    searchParams.get('status')?.toLowerCase(),
  )
  const category = searchParams.get('category')
  const startDate = searchParams.get('startDate')
  const endDate = searchParams.get('endDate')

  const filters: TransactionFilters = { page, perPage }

  if (title.success && title.data) filters.title = title.data
  if (type.success) filters.type = type.data
  if (status.success) filters.status = status.data
  if (category) filters.category = category
  if (startDate) filters.startDate = startDate
  if (endDate) filters.endDate = endDate

  return filters
}

export function getRecurrenceFilters(
  searchParams: ReadonlyURLSearchParams,
): RecurrenceFilters {
  const page = searchParams.get('page') ?? '1'
  const perPage = searchParams.get('perPage') ?? '10'

  const title = titleFilterSchema.safeParse(searchParams.get('title') ?? '')
  const type = recurrenceTypeSchema.safeParse(
    searchParams.get('type')?.toLowerCase(),
  )
  const status = recurrenceStatusSchema.safeParse(
    searchParams.get('status')?.toLowerCase(),
  )
  const category = searchParams.get('category')
  const frequency = recurrenceFrequencySchema.safeParse(
    searchParams.get('frequency')?.toLowerCase(),
  )

  const filters: RecurrenceFilters = { page, perPage }

  if (title.success && title.data) filters.title = title.data
  if (type.success) filters.type = type.data
  if (status.success) filters.status = status.data
  if (category) filters.category = category
  if (frequency.success) filters.frequency = frequency.data

  return filters
}

export function getCategoryFilters(
  searchParams: ReadonlyURLSearchParams,
): CategoryFilters {
  const page = normalizePageParam(searchParams.get('page'), 1)
  const perPage = normalizePageParam(searchParams.get('perPage'), 12, 50)

  const name = categoryNameFilterSchema.safeParse(
    searchParams.get('name') ?? '',
  )

  const filters: CategoryFilters = { page, perPage }

  if (name.success && name.data) filters.name = name.data

  return filters
}

function normalizePageParam(
  value: string | null,
  fallback: number,
  max = Number.MAX_SAFE_INTEGER,
) {
  const number = Number(value)

  return String(
    Number.isSafeInteger(number) && number >= 1 && number <= max
      ? number
      : fallback,
  )
}

export function hasActiveListFilters({
  page: _page,
  perPage: _perPage,
  ...filters
}: TransactionFilters | RecurrenceFilters | CategoryFilters) {
  return Object.values(filters).some(Boolean)
}
