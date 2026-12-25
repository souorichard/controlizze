import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'

const { transactions, categories, users } = schema

export const transactionCategoryJoin = and(
  eq(transactions.categoryId, categories.id),
  eq(transactions.orgId, categories.orgId),
)

export function selectTransactionsWithRelations() {
  return db
    .select({
      id: transactions.id,
      title: transactions.title,
      description: transactions.description,
      type: transactions.type,
      category: {
        id: categories.id,
        name: categories.name,
        color: categories.color,
      },
      amount: transactions.amount,
      status: transactions.status,
      transactionDate: transactions.transactionDate,
      owner: {
        id: users.id,
        name: users.name,
        avatarUrl: users.avatarUrl,
      },
      createdAt: transactions.createdAt,
    })
    .from(transactions)
    .leftJoin(categories, transactionCategoryJoin)
    .leftJoin(users, eq(transactions.ownerId, users.id))
}
