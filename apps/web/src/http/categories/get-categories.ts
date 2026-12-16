import type { Category } from '@/interfaces/category'
import type { CategoryFilters } from '@/interfaces/category-filters'
import { api } from '../api-client'

interface GetCategoriesRequest {
  org: string
  filters: CategoryFilters
  signal: AbortSignal
}

export interface GetCategoriesResponse {
  categories: Category[]
  meta: {
    page: number
    perPage: number
    total: number
    totalPages: number
  }
}

export function getCategories({ org, filters, signal }: GetCategoriesRequest) {
  return api.get(`orgs/${encodeURIComponent(org)}/categories`, {
    searchParams: { ...filters },
    signal,
    cache: 'no-store',
    retry: 0,
    throwHttpErrors: false,
    next: { tags: [`${org}/categories`] },
  })
}
