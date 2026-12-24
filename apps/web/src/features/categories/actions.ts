'use server'

import { createCategory } from '@/http/categories/create-category'
import { deleteCategory } from '@/http/categories/delete-category'
import { updateCategory } from '@/http/categories/update-category'
import type { ActionResponse } from '@/interfaces/action'
import { actionError } from '@/utils/action-error'
import type { CategoryData } from './schema'

export async function createCategoryAction(
  org: string,
  { name, color }: CategoryData,
): Promise<ActionResponse> {
  try {
    await createCategory({
      org,
      name,
      color,
    })
  } catch (error) {
    return await actionError(error)
  }

  return {
    success: true,
    message: 'Successfully created category',
  }
}

export async function updateCategoryAction(
  org: string,
  categoryId: string,
  { name, color }: CategoryData,
): Promise<ActionResponse> {
  try {
    await updateCategory({
      org,
      categoryId,
      name,
      color,
    })
  } catch (error) {
    return await actionError(error)
  }

  return {
    success: true,
    message: 'Successfully updated category',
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
