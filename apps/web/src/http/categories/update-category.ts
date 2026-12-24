import { api } from '../api-client'

interface UpdateCategoryRequest {
  org: string
  categoryId: string
  name: string
  color: string
}

export async function updateCategory({
  org,
  categoryId,
  name,
  color,
}: UpdateCategoryRequest): Promise<void> {
  await api.put(`orgs/${org}/categories/${categoryId}`, {
    json: {
      name,
      color,
    },
  })
}
