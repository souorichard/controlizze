import ky from 'ky'
import type { CategoryFilters } from '@/interfaces/category-filters'
import type { GetCategoriesResponse } from './get-categories'

export function getCategoryPage(
  org: string,
  filters: CategoryFilters,
  signal: AbortSignal,
) {
  return ky
    .get(`/api/orgs/${encodeURIComponent(org)}/categories`, {
      searchParams: { ...filters },
      signal,
      retry: 0,
    })
    .json<GetCategoriesResponse>()
}
