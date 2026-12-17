import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { lockFinancialOrganization } from '../orgs/lock-financial-organization.ts'

export async function deleteCategory(
  organizationId: string,
  categoryId: string,
  userId: string,
) {
  const { categories } = schema
  await db.transaction(async (tx) => {
    await lockFinancialOrganization(tx, organizationId, userId)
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
