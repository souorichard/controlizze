import { z } from 'zod'

export const categoryNameFilterSchema = z
  .string()
  .refine((name) => name === '' || name.trim() !== '', {
    message: 'Category name cannot contain only spaces',
  })
  .trim()
  .refine((name) => name === '' || name.length >= 3, {
    message: 'Enter at least 3 characters to search categories',
  })

export interface CategoryFilters {
  name?: string
  page?: string
  perPage?: string
}
