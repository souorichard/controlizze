import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { NotFoundError } from '../../http/errors/not-found-error.ts'

interface GetCategoryOptions {
  organizationId: string
  categoryId: string
}

export async function getCategory({
  organizationId,
  categoryId,
}: GetCategoryOptions) {
  const { categories, users } = schema
  const [category] = await db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      color: categories.color,
      owner: {
        id: users.id,
        name: users.name,
        avatarUrl: users.avatarUrl,
      },
      createdAt: categories.createdAt,
    })
    .from(categories)
    .innerJoin(users, eq(categories.ownerId, users.id))
    .where(
      and(eq(categories.id, categoryId), eq(categories.orgId, organizationId)),
    )
    .limit(1)

  if (!category) {
    throw new NotFoundError('Category not found')
  }

  return category
}
