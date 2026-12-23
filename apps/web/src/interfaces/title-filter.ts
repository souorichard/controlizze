import { z } from 'zod'

export const titleFilterSchema = z
  .string()
  .refine((title) => title === '' || title.trim() !== '', {
    message: 'Title cannot contain only spaces',
  })
  .trim()
  .refine((title) => title === '' || title.length >= 3, {
    message: 'Enter at least 3 characters to search',
  })
