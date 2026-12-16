'use server'

import { deleteCategory } from '@/http/categories/delete-category'
import type { ActionResponse } from '@/interfaces/action'
import { actionError } from '@/utils/action-error'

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
