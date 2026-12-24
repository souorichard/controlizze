import z from 'zod'
import { createSlug } from '../../../utils/create-slug.ts'

export const categorySchema = z.object({
  name: z
    .string({ message: 'Enter a name' })
    .trim()
    .min(1, 'Enter a name')
    .refine(
      (name) => name === '' || /[a-z0-9]/.test(createSlug(name)),
      'Enter a name with at least one letter from A to Z or a digit',
    ),
  color: z
    .string()
    .regex(
      /^(?:var\(--chart-(?:[1-9]|1\d|20)\)|#[\da-fA-F]{3,4}|#[\da-fA-F]{6}|#[\da-fA-F]{8})$/,
      'Choose a color from the palette or enter a valid hex color',
    ),
})
