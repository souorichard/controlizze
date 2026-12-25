import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { lockFinancialOrganization } from '../orgs/lock-financial-organization.ts'
import { requireCategoryWriteAccess } from './require-category-write-access.ts'

interface DeleteCategoryOptions {
  organizationId: string
  categoryId: string
  userId: string
}

export async function deleteCategory({
  organizationId,
  categoryId,
  userId,
}: DeleteCategoryOptions) {
  const { categories } = schema
  await db.transaction(async (tx) => {
    const { role } = await lockFinancialOrganization(tx, {
      organizationId,
      userId,
    })
    requireCategoryWriteAccess(userId, role, 'delete')

    await tx
      .delete(categories)
      .where(
        and(
          eq(categories.id, categoryId),
          eq(categories.orgId, organizationId),
        ),
      )
  })
}
