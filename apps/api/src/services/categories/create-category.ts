import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { createSlug } from '../../utils/create-slug.ts'
import { lockFinancialOrganization } from '../orgs/lock-financial-organization.ts'
import { requireCategoryWriteAccess } from './require-category-write-access.ts'
import { rethrowCategoryWriteError } from './rethrow-category-write-error.ts'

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
  const transaction = db.transaction(async (tx) => {
    const { role } = await lockFinancialOrganization(tx, {
      organizationId,
      userId,
    })
    requireCategoryWriteAccess(userId, role, 'create')

    const [category] = await tx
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
  })

  return transaction.catch(rethrowCategoryWriteError)
}
