import dayjs from 'dayjs'
import { and, eq, gte, lt, ne, sql } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'

interface GetTotalTransactionsAmountOptions {
  type: 'INCOME' | 'EXPENSE'
  accumulated?: boolean
}

export async function getTotalTransactionsAmount(
  organizationId: string,
  options: GetTotalTransactionsAmountOptions,
) {
  const today = dayjs()
  const currentMonth = today.startOf('month')
  const lastMonth = currentMonth.subtract(1, 'month')
  const nextMonth = currentMonth.add(1, 'month')

  const amountSum =
    sql<number>`coalesce(sum(${schema.transactions.amount}), 0)`.mapWith(Number)

  const baseFilters = [
    eq(schema.transactions.orgId, organizationId),
    eq(schema.transactions.type, options.type),
    ne(schema.transactions.status, 'CANCELED'),
  ]

  const isAccumulated = options.accumulated

  if (isAccumulated) {
    const [[total], [totalLastMonth]] = await Promise.all([
      db
        .select({ amount: amountSum })
        .from(schema.transactions)
        .where(and(...baseFilters)),

      db
        .select({ amount: amountSum })
        .from(schema.transactions)
        .where(
          and(
            ...baseFilters,
            lt(schema.transactions.transactionDate, currentMonth.toDate()),
          ),
        ),
    ])

    return {
      totalAmount: total.amount ?? 0,
      totalLastMonthAmount: totalLastMonth.amount ?? 0,
    }
  }

  const [[total], [totalLastMonth]] = await Promise.all([
    db
      .select({ amount: amountSum })
      .from(schema.transactions)
      .where(
        and(
          ...baseFilters,
          gte(schema.transactions.transactionDate, currentMonth.toDate()),
          lt(schema.transactions.transactionDate, nextMonth.toDate()),
        ),
      ),

    db
      .select({ amount: amountSum })
      .from(schema.transactions)
      .where(
        and(
          ...baseFilters,
          gte(schema.transactions.transactionDate, lastMonth.toDate()),
          lt(schema.transactions.transactionDate, currentMonth.toDate()),
        ),
      ),
  ])

  return {
    totalAmount: total.amount ?? 0,
    totalLastMonthAmount: totalLastMonth.amount ?? 0,
  }
}
