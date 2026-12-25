import { and, asc, desc, eq, gte, lt, ne, sql } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { transactionCategoryJoin } from '../transactions/select-transactions-with-relations.ts'
import { getMetricsMonthPeriod } from './get-metrics-month-period.ts'

const NEUTRAL_CATEGORY_COLOR = '#6b7280'

export async function getTopExpenseCategories(organizationId: string) {
  const { start, endExclusive } = getMetricsMonthPeriod(1)

  const amountSum =
    sql`coalesce(sum(${schema.transactions.amount}), 0)`.mapWith(BigInt)

  const topExpenses = await db
    .select({
      category: sql<string>`coalesce(${schema.categories.name}, 'Uncategorized')`,
      color: sql<string>`coalesce(${schema.categories.color}, ${NEUTRAL_CATEGORY_COLOR})`,
      amountInCents: amountSum,
      totalInCents: sql`sum(${amountSum}) over ()`.mapWith(BigInt),
      categoryCount: sql`count(*) over ()`.mapWith(Number),
    })
    .from(schema.transactions)
    .leftJoin(schema.categories, transactionCategoryJoin)
    .where(
      and(
        eq(schema.transactions.orgId, organizationId),
        eq(schema.transactions.type, 'expense'),
        ne(schema.transactions.status, 'canceled'),
        gte(schema.transactions.transactionDate, start),
        lt(schema.transactions.transactionDate, endExclusive),
      ),
    )
    .groupBy(
      schema.categories.id,
      schema.categories.name,
      schema.categories.color,
    )
    .orderBy(desc(amountSum), asc(schema.categories.id))
    .limit(5)

  const [firstCategory] = topExpenses
  if (!firstCategory) return { totalInCents: 0n, categories: [] }

  const { totalInCents, categoryCount } = firstCategory
  const categories = topExpenses.map(({ category, color, amountInCents }) => ({
    category,
    color,
    amountInCents,
  }))

  if (categoryCount > topExpenses.length) {
    const topAmountInCents = categories.reduce(
      (total, item) => total + item.amountInCents,
      0n,
    )

    categories.push({
      category: 'Others',
      color: NEUTRAL_CATEGORY_COLOR,
      amountInCents: totalInCents - topAmountInCents,
    })
  }

  return {
    totalInCents,
    categories: categories.map(({ category, color, amountInCents }) => {
      const percentage =
        totalInCents === 0n
          ? 0
          : (Number(amountInCents) / Number(totalInCents)) * 100

      return {
        category,
        color,
        amountInCents,
        // Negative expenses can place a share of the net total outside the range.
        percentage: Math.min(100, Math.max(0, percentage)),
      }
    }),
  }
}
