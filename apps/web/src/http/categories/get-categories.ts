import type { Category } from '@/interfaces/category'
import type { HttpCategoryFilters } from '@/interfaces/category-filters'
import { api } from '../api-client'

interface GetCategoriesRequest {
  org: string
  filters?: HttpCategoryFilters
}

interface GetCategoriesResponse {
  categories: Category[]
  meta: {
    page: number
    perPage: number
    total: number
    totalPages: number
  }
}

export async function getCategories({ org, filters }: GetCategoriesRequest) {
  const response = await api
    .get(`orgs/${org}/categories`, {
      searchParams: {
        ...filters,
      },
      next: {
        tags: [`${org}/categories`],
      },
    })
    .json<GetCategoriesResponse>()

  return response
}
