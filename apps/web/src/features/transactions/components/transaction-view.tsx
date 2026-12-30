'use client'

import type { User } from '@controlizze/rbac'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'next/navigation'
import { Pagination } from '@/components/pagination'
import { useOrg } from '@/hooks/use-org'
import { usePageRecovery } from '@/hooks/use-page-recovery'
import { getTransactionFilters, hasActiveListFilters } from '@/utils/filters'
import { getTransactionsAction } from '../actions'
import { TransactionFilters } from './filters/transaction-filters'
import { TransactionList } from './transaction-list'

interface TransactionViewProps {
  actor: User
}

export function TransactionView({ actor }: TransactionViewProps) {
  const org = useOrg()
  const searchParams = useSearchParams()

  const filters = getTransactionFilters(searchParams)
  const hasActiveFilters = hasActiveListFilters(filters)

  const { data, isLoading, isError, isSuccess, isFetching, refetch } = useQuery(
    {
      queryKey: ['transactions', org, filters],
      queryFn: () => getTransactionsAction(org, filters),
    },
  )

  const page = Number(filters.page)
  const perPage = Number(filters.perPage)

  const { handlePageChange, isOutsidePageRange } = usePageRecovery({
    page,
    totalPages: isSuccess ? data.meta.totalPages : undefined,
    isFetching,
  })

  const showLoading = isLoading || isOutsidePageRange
  const hasPagination =
    !showLoading && !isError && data && data.meta.totalPages > 1

  return (
    <div className="space-y-3">
      <TransactionFilters
        filters={filters}
        hasActiveFilters={hasActiveFilters}
      />

      <div className="space-y-2">
        <TransactionList
          actor={actor}
          transactions={data?.transactions}
          isLoading={showLoading}
          isError={isError}
          hasActiveFilters={hasActiveFilters}
          onRetry={() => void refetch({ cancelRefetch: false })}
          isRetrying={isFetching}
        />

        {hasPagination && (
          <Pagination
            page={page}
            perPage={perPage}
            total={data.meta.total}
            onPageChange={handlePageChange}
          />
        )}
      </div>
    </div>
  )
}
