import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { NotFoundError } from '../../http/errors/not-found-error.ts'
import { createSlug } from '../../utils/create-slug.ts'
import { lockFinancialOrganization } from '../orgs/lock-financial-organization.ts'
import { requireCategoryWriteAccess } from './require-category-write-access.ts'
import { rethrowCategoryWriteError } from './rethrow-category-write-error.ts'

interface UpdateCategoryOptions
  extends Pick<typeof schema.categories.$inferSelect, 'name' | 'color'> {
  organizationId: string
  categoryId: string
  userId: string
}

export async function updateCategory({
  organizationId,
  categoryId,
  userId,
  name,
  color,
}: UpdateCategoryOptions) {
  const target = and(
    eq(schema.categories.id, categoryId),
    eq(schema.categories.orgId, organizationId),
  )
  const transaction = db.transaction(async (tx) => {
    const { role } = await lockFinancialOrganization(tx, {
      organizationId,
      userId,
    })
    requireCategoryWriteAccess(userId, role, 'update')

    const [category] = await tx
      .update(schema.categories)
      .set({ name, slug: createSlug(name), color })
      .where(target)
      .returning({ id: schema.categories.id })

    if (!category) throw new NotFoundError('Category not found')
  })

  await transaction.catch(rethrowCategoryWriteError)
}
