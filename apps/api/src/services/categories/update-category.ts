import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { NotFoundError } from '../../http/errors/not-found-error.ts'
import { createSlug } from '../../utils/create-slug.ts'

interface UpdateCategoryOptions
  extends Pick<typeof schema.categories.$inferSelect, 'name' | 'color'> {
  organizationId: string
  categoryId: string
}

export async function updateCategory({
  organizationId,
  categoryId,
  name,
  color,
}: UpdateCategoryOptions) {
  const target = and(
    eq(schema.categories.id, categoryId),
    eq(schema.categories.orgId, organizationId),
  )
  const [category] = await db
    .select({ id: schema.categories.id })
    .from(schema.categories)
    .where(target)

  if (!category) {
    throw new NotFoundError('Category not found')
  }

  await db
    .update(schema.categories)
    .set({ name, slug: createSlug(name), color })
    .where(target)
}
