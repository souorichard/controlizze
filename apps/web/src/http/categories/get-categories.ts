import { api } from '../api-client'

interface Category {
  id: string
  name: string
  slug: string
  color: string
  owner: {
    id: string
    name: string | null
    avatarUrl: string | null
  }
  createdAt: string
}

interface CategoriesFilter {
  page?: string
  perPage?: string
  name?: string
}

interface GetCategoriesRequest {
  org: string
  filters?: CategoriesFilter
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
