'use client'

import { useQuery } from '@tanstack/react-query'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect } from 'react'
import { Pagination } from '@/components/pagination'
import { useOrg } from '@/hooks/use-org'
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
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const filters = getCategoryFilters(searchParams)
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
    queryKey: ['categories', org, filters],
    queryFn: ({ signal }) => getCategoryPage(org, filters, signal),
  })

  const page = Number(filters.page)
  const perPage = Number(filters.perPage)
  const currentQuery = searchParams.toString()
  const lastValidPage =
    isSuccess &&
    !isPlaceholderData &&
    data.meta.page === page &&
    data.meta.perPage === perPage &&
    data.categories.length === 0
      ? Math.max(1, data.meta.totalPages)
      : undefined
  const isOutsidePageRange = lastValidPage !== undefined && page > lastValidPage
  const isRecoveringPage = isOutsidePageRange && !isFetching && !isStale
  const showLoading =
    isLoading || isRecoveringPage || (isOutsidePageRange && isFetching)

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
    if (isRecoveringPage) handlePageChange(lastValidPage)
  }, [handlePageChange, isRecoveringPage, lastValidPage])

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
