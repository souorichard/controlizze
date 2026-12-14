'use server'

import { deleteCategory } from '@/http/categories/delete-category'
import { getCategories } from '@/http/categories/get-categories'
import type { ActionResponse } from '@/interfaces/action'
import type { CategoryFilters } from '@/interfaces/category-filters'
import { actionError } from '@/utils/action-error'

export async function getCategoriesAction(
  org: string,
  { name, page, perPage }: CategoryFilters,
) {
  const { categories, meta } = await getCategories({
    org,
    filters: {
      page: page === undefined ? undefined : Number(page),
      perPage: perPage === undefined ? undefined : Number(perPage),
      name,
    },
  })

  return {
    categories,
    meta,
  }
}

export async function deleteCategoryAction(
  org: string,
  categoryId: string,
): Promise<ActionResponse> {
  try {
    await deleteCategory({
      org,
      categoryId,
    })
  } catch (error) {
    return await actionError(error)
  }

  return {
    success: true,
    message: 'Successfully deleted category',
  }
}
