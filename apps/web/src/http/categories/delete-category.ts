import { api } from '../api-client'

interface DeleteCategoryRequest {
  org: string
  categoryId: string
}

export async function deleteCategory({
  org,
  categoryId,
}: DeleteCategoryRequest): Promise<void> {
  await api.delete(`orgs/${org}/categories/${categoryId}`)
}
