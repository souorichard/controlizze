import { and, count, eq, sum } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'

export async function getPendingTransactions(organizationId: string) {
  const [result] = await db
    .select({
      total: sum(schema.transactions.amount),
      count: count(),
    })
    .from(schema.transactions)
    .where(
      and(
        eq(schema.transactions.orgId, organizationId),
        eq(schema.transactions.status, 'pending'),
      ),
    )

  return result
}
