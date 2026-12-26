'use client'

import type { User } from '@controlizze/rbac'
import { useQuery } from '@tanstack/react-query'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect } from 'react'
import { Pagination } from '@/components/pagination'
import { useOrg } from '@/hooks/use-org'
import { getTransactionFilters, hasActiveListFilters } from '@/utils/filters'
import { getTransactionsAction } from '../actions'
import { TransactionFilters } from './filters/transaction-filters'
import { TransactionList } from './transaction-list'

interface TransactionViewProps {
  actor: User
}

export function TransactionView({ actor }: TransactionViewProps) {
  const org = useOrg()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const filters = getTransactionFilters(searchParams)
  const hasActiveFilters = hasActiveListFilters(filters)

  const {
    data,
    isLoading,
    isError,
    isSuccess,
    isFetching,
    isStale,
    isPlaceholderData,
    refetch,
  } = useQuery({
    queryKey: ['transactions', org, filters],
    queryFn: () => getTransactionsAction(org, filters),
  })
  const page = Number(filters.page)
  const currentQuery = searchParams.toString()
  const lastValidPage =
    isSuccess &&
    !isFetching &&
    !isStale &&
    !isPlaceholderData &&
    data.meta.page === page
      ? Math.max(1, data.meta.totalPages)
      : undefined

  const handlePageChange = useCallback(
    (page: number) => {
      const params = new URLSearchParams(currentQuery)

      if (page === 1) {
        params.delete('page')
      } else {
        params.set('page', String(page))
      }

      const query = params.toString()

      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      })
    },
    [currentQuery, pathname, router],
  )

  useEffect(() => {
    if (lastValidPage !== undefined && page > lastValidPage) {
      handlePageChange(lastValidPage)
    }
  }, [handlePageChange, lastValidPage, page])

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
          isLoading={isLoading}
          isError={isError}
          hasActiveFilters={hasActiveFilters}
          onRetry={() => void refetch({ cancelRefetch: false })}
          isRetrying={isFetching}
        />

        {!isLoading && !isError && data && (
          <Pagination
            page={page}
            perPage={Number(filters.perPage)}
            total={data.meta.total}
            onPageChange={handlePageChange}
          />
        )}
      </div>
    </div>
  )
}
