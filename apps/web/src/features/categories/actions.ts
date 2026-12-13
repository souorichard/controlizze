'use server'

import { getCategories } from '@/http/categories/get-categories'
import type { CategoryFilters } from '@/interfaces/category-filters'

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
