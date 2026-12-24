import z from 'zod/v3'
import { isCategoryColor } from '@/utils/category-color'

export const categorySchema = z.object({
  name: z
    .string({ message: 'Enter a name' })
    .trim()
    .min(1, 'Enter a name')
    .refine(
      (name) => name === '' || /[a-z0-9]/i.test(name.normalize('NFD')),
      'Enter a name with at least one letter from A to Z or a digit',
    ),
  color: z
    .string({ message: 'Enter a color' })
    .min(1, 'Enter a color')
    .refine(
      (color) => color === '' || isCategoryColor(color),
      'Choose a color from the palette',
    ),
})

export type CategoryData = z.infer<typeof categorySchema>
