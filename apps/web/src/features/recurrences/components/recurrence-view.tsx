'use client'

import { useQuery } from '@tanstack/react-query'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Pagination } from '@/components/pagination'
import { useOrg } from '@/hooks/use-org'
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
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const filters = getRecurrenceFilters(searchParams)
  const hasActiveFilters = hasActiveListFilters(filters)

  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['recurrences', org, filters],
    queryFn: () => getRecurrencesAction(org, filters),
  })

  function handlePageChange(page: number) {
    const params = new URLSearchParams(searchParams.toString())

    if (page === 1) {
      params.delete('page')
    } else {
      params.set('page', String(page))
    }

    const query = params.toString()

    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    })
  }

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
          isLoading={isLoading}
          isError={isError}
          hasActiveFilters={hasActiveFilters}
          onRetry={() => void refetch({ cancelRefetch: false })}
          isRetrying={isFetching}
        />

        {!isLoading && !isError && data && (
          <Pagination
            page={Number(filters.page)}
            perPage={Number(filters.perPage)}
            total={data.meta.total}
            onPageChange={handlePageChange}
          />
        )}
      </div>
    </div>
  )
}
