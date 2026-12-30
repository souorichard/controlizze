'use client'

import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'next/navigation'
import { Pagination } from '@/components/pagination'
import { useOrg } from '@/hooks/use-org'
import { usePageRecovery } from '@/hooks/use-page-recovery'
import { getRecurrenceFilters, hasActiveListFilters } from '@/utils/filters'
import { getRecurrencesAction } from '../actions'
import { RecurrenceFilters } from './filters/recurrence-filters'
import { RecurrenceList } from './recurrence-list'

interface RecurrenceViewProps {
  canManageRecurrences: boolean
  currentUserId: string
}

export function RecurrenceView({
  canManageRecurrences,
  currentUserId,
}: RecurrenceViewProps) {
  const org = useOrg()
  const searchParams = useSearchParams()

  const filters = getRecurrenceFilters(searchParams)
  const hasActiveFilters = hasActiveListFilters(filters)

  const { data, isLoading, isError, isSuccess, isFetching, refetch } = useQuery(
    {
      queryKey: ['recurrences', org, filters],
      queryFn: () => getRecurrencesAction(org, filters),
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
      <RecurrenceFilters
        filters={filters}
        hasActiveFilters={hasActiveFilters}
      />

      <div className="space-y-2">
        <RecurrenceList
          canManageRecurrences={canManageRecurrences}
          currentUserId={currentUserId}
          recurrences={data?.recurrences}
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
