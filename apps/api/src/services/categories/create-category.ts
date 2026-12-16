import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { createSlug } from '../../utils/create-slug.ts'

interface CreateCategoryOptions
  extends Pick<typeof schema.categories.$inferSelect, 'name' | 'color'> {
  organizationId: string
  userId: string
}

export async function createCategory({
  organizationId,
  userId,
  name,
  color,
}: CreateCategoryOptions) {
  const [category] = await db
    .insert(schema.categories)
    .values({
      name,
      slug: createSlug(name),
      color,
      ownerId: userId,
      orgId: organizationId,
    })
    .returning({ id: schema.categories.id })

  return category
}
