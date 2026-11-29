import { and, eq, gte, lt, ne, sql } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { getMetricsMonthPeriod } from './get-metrics-month-period.ts'

export interface TransactionAmountOptions {
  type: (typeof schema.transactions.$inferSelect)['type']
  accumulated?: boolean
}

export async function getTransactionAmountTotals(
  organizationId: string,
  { type, accumulated }: Partial<TransactionAmountOptions>,
) {
  const {
    months: [lastMonth, currentMonth],
    endExclusive,
  } = getMetricsMonthPeriod(2)
  const { amount, transactionDate } = schema.transactions
  const currentTotal = accumulated
    ? sql`sum(${amount})`
    : sql`sum(${amount}) filter (where ${gte(transactionDate, currentMonth.start)})`
  const lastMonthTotal = sql`sum(${amount}) filter (where ${lt(transactionDate, currentMonth.start)})`

  const totals = await db
    .select({
      type: schema.transactions.type,
      totalAmount: sql`coalesce(${currentTotal}, 0)`.mapWith(BigInt),
      totalLastMonthAmount: sql`coalesce(${lastMonthTotal}, 0)`.mapWith(BigInt),
    })
    .from(schema.transactions)
    .where(
      and(
        eq(schema.transactions.orgId, organizationId),
        type ? eq(schema.transactions.type, type) : undefined,
        ne(schema.transactions.status, 'CANCELED'),
        accumulated ? undefined : gte(transactionDate, lastMonth.start),
        lt(transactionDate, endExclusive),
      ),
    )
    .groupBy(schema.transactions.type)

  return new Map(totals.map((row) => [row.type, row]))
}
