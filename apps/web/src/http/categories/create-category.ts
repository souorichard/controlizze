import { api } from '../api-client'

interface CreateCategoryRequest {
  org: string
  name: string
  color: string
}

interface CreateCategoryResponse {
  categoryId: string
}

export async function createCategory({
  org,
  name,
  color,
}: CreateCategoryRequest): Promise<CreateCategoryResponse> {
  return api
    .post(`orgs/${org}/categories`, {
      json: {
        name,
        color,
      },
    })
    .json<CreateCategoryResponse>()
}
