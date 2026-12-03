interface BaseCategoryFilters {
  name?: string
}

export interface CategoryFilters extends BaseCategoryFilters {
  page?: string
  perPage?: string
}

export interface HttpCategoryFilters extends BaseCategoryFilters {
  page?: number
  perPage?: number
}
