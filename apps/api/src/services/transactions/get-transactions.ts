import { and, count, desc, eq, gte, ilike, lte } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import {
  selectTransactionsWithRelations,
  transactionCategoryJoin,
} from './select-transactions-with-relations.ts'
import type { TransactionRecord } from './transaction-details.ts'

interface GetTransactionsOptions {
  organizationId: string
  title?: string
  type?: TransactionRecord['type']
  status?: TransactionRecord['status']
  categorySlug?: string
  startDate?: Date
  endDate?: Date
  page: number
  perPage: number
}

export async function getTransactions({
  organizationId,
  title,
  type,
  status,
  categorySlug,
  startDate,
  endDate,
  page,
  perPage,
}: GetTransactionsOptions) {
  const { transactions, categories } = schema
  const filters = and(
    eq(transactions.orgId, organizationId),
    title ? ilike(transactions.title, `%${title}%`) : undefined,
    type ? eq(transactions.type, type) : undefined,
    status ? eq(transactions.status, status) : undefined,
    categorySlug ? eq(categories.slug, categorySlug) : undefined,
    startDate ? gte(transactions.transactionDate, startDate) : undefined,
    endDate ? lte(transactions.transactionDate, endDate) : undefined,
  )

  const [{ total }] = await db
    .select({ total: count() })
    .from(transactions)
    .leftJoin(categories, transactionCategoryJoin)
    .where(filters)

  const rows = await selectTransactionsWithRelations()
    .where(filters)
    .limit(perPage)
    .offset((page - 1) * perPage)
    .orderBy(desc(transactions.transactionDate), desc(transactions.createdAt))

  return { transactions: rows, total }
}
