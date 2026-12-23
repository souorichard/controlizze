import type { Category } from '@/interfaces/category'
import { api } from '../api-client'

interface GetCategoryRequest {
  org: string
  categoryId: string
}

export interface GetCategoryResponse {
  category: Category
}

export function getCategory({ org, categoryId }: GetCategoryRequest) {
  return api
    .get(`orgs/${org}/categories/${categoryId}`, {
      next: {
        tags: [`${org}/categories`],
      },
    })
    .json<GetCategoryResponse>()
}
