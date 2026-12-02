import type { ReadonlyURLSearchParams } from 'next/navigation'
import type { TransactionFilters } from '@/interfaces/transaction-filters'

export function getTransactionsFilter(
  searchParams: ReadonlyURLSearchParams,
): TransactionFilters {
  const page = searchParams.get('page') ?? '1'
  const perPage = searchParams.get('perPage') ?? '10'

  const title = searchParams.get('title')
  const type = searchParams.get('type')?.toLowerCase()
  const status = searchParams.get('status')?.toLowerCase()
  const category = searchParams.get('category')
  const startDate = searchParams.get('startDate')
  const endDate = searchParams.get('endDate')

  const filters: TransactionFilters = { page, perPage }

  if (title) filters.title = title
  if (type === 'expense' || type === 'income') filters.type = type
  if (status === 'pending' || status === 'paid' || status === 'canceled') {
    filters.status = status
  }
  if (category) filters.category = category
  if (startDate) filters.startDate = startDate
  if (endDate) filters.endDate = endDate

  return filters
}
