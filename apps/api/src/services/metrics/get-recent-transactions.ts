import { and, desc, eq, lte } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { transactionCategoryJoin } from '../transactions/select-transactions-with-relations.ts'

export async function getRecentTransactions(
  organizationId: string,
  limit: number,
) {
  return db
    .select({
      id: schema.transactions.id,
      title: schema.transactions.title,
      description: schema.transactions.description,
      type: schema.transactions.type,
      category: {
        id: schema.categories.id,
        name: schema.categories.name,
        color: schema.categories.color,
      },
      amount: schema.transactions.amount,
      status: schema.transactions.status,
      transactionDate: schema.transactions.transactionDate,
    })
    .from(schema.transactions)
    .leftJoin(schema.categories, transactionCategoryJoin)
    .where(
      and(
        eq(schema.transactions.orgId, organizationId),
        lte(schema.transactions.transactionDate, new Date()),
      ),
    )
    .orderBy(
      desc(schema.transactions.transactionDate),
      desc(schema.transactions.createdAt),
    )
    .limit(limit)
}
