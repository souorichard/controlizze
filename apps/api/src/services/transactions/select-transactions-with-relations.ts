import { eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'

export function selectTransactionsWithRelations() {
  const { transactions, categories, users } = schema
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
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .innerJoin(users, eq(transactions.ownerId, users.id))
}
