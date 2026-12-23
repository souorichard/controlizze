import z from 'zod/v3'

export const categorySchema = z.object({
  name: z.string({ message: 'Enter a name' }).min(1, 'Enter a name'),
  color: z.string({ message: 'Enter a color' }).min(1, 'Enter a color'),
})

export type CategoryData = z.infer<typeof categorySchema>
