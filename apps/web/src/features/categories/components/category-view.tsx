'use client'

import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'next/navigation'
import { Pagination } from '@/components/pagination'
import { useOrg } from '@/hooks/use-org'
import { usePageRecovery } from '@/hooks/use-page-recovery'
import { getCategoryPage } from '@/http/categories/get-category-page'
import { getCategoryFilters, hasActiveListFilters } from '@/utils/filters'
import { CategoryGrid } from './category-grid'
import { CategoryFilters } from './filters/category-filters'

interface CategoryViewProps {
  canManageCategories: boolean
  currentUserId: string
}

export function CategoryView({
  canManageCategories,
  currentUserId,
}: CategoryViewProps) {
  const org = useOrg()
  const searchParams = useSearchParams()

  const filters = getCategoryFilters(searchParams)
  const hasActiveFilters = hasActiveListFilters(filters)

  const { data, isLoading, isError, isSuccess, isFetching, refetch } = useQuery(
    {
      queryKey: ['categories', org, filters],
      queryFn: ({ signal }) => getCategoryPage(org, filters, signal),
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
      <CategoryFilters
        activeName={filters.name ?? ''}
        hasActiveFilters={hasActiveFilters}
      />

      <div className="space-y-2">
        <CategoryGrid
          canManageCategories={canManageCategories}
          currentUserId={currentUserId}
          categories={data?.categories}
          isLoading={showLoading}
          isError={isError}
          hasActiveFilters={hasActiveFilters}
          skeletonCount={perPage}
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
