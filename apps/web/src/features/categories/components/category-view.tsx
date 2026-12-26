'use client'

import { useQuery } from '@tanstack/react-query'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Pagination } from '@/components/pagination'
import { useOrg } from '@/hooks/use-org'
import { getCategoryPage } from '@/http/categories/get-category-page'
import { getCategoryFilters } from '@/utils/filters'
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

  const { data, isLoading, isError } = useQuery({
    queryKey: ['categories', org, filters],
    queryFn: ({ signal }) => getCategoryPage(org, filters, signal),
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

  // const hasActiveFilters =

  const hasPagination =
    !isLoading && !isError && data && data.meta.totalPages > 1

  return (
    <div className="space-y-3">
      <CategoryFilters />

      <div className="space-y-2">
        <CategoryGrid
          canManageCategories={canManageCategories}
          currentUserId={currentUserId}
          categories={data?.categories}
          isLoading={isLoading}
          isError={isError}
        />

        {hasPagination && (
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
