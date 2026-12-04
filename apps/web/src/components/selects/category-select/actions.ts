'use server'

import { getCategories } from '@/http/categories/get-categories'

export async function getCategoriesAction(org: string) {
  const { categories, meta } = await getCategories({
    org,
  })

  return {
    categories,
    meta,
  }
}
