import { sql } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import {
  type getMetricsMonthPeriod,
  METRICS_TIME_ZONE,
} from './get-metrics-month-period.ts'

type MonthlyTransactionRow = {
  month: string | null
  incomes: string | null
  expenses: string | null
  opening_balance?: string
}

interface GetMonthlyTransactionTotalsOptions {
  organizationId: string
  period: ReturnType<typeof getMetricsMonthPeriod>
  includeOpeningBalance?: boolean
}

export async function getMonthlyTransactionTotals({
  organizationId,
  period: { start, endExclusive, months },
  includeOpeningBalance = false,
}: GetMonthlyTransactionTotalsOptions) {
  const monthlyTotalsQuery = sql`
    SELECT
      TO_CHAR(
        ${schema.transactions.transactionDate} AT TIME ZONE ${METRICS_TIME_ZONE},
        'YYYY-MM'
      ) AS month,
      COALESCE(SUM(CASE WHEN ${schema.transactions.type} = 'income' THEN ${schema.transactions.amount} ELSE 0 END), 0) as incomes,
      COALESCE(SUM(CASE WHEN ${schema.transactions.type} = 'expense' THEN ${schema.transactions.amount} ELSE 0 END), 0) as expenses
    FROM ${schema.transactions}
    WHERE ${schema.transactions.orgId} = ${organizationId}
      AND ${schema.transactions.status} != 'canceled'
      AND ${schema.transactions.transactionDate} >= ${start}
      AND ${schema.transactions.transactionDate} < ${endExclusive}
    GROUP BY month
    ORDER BY month ASC
  `
  const query = includeOpeningBalance
    ? sql`
      WITH opening AS (
        SELECT COALESCE(SUM(CASE
          WHEN ${schema.transactions.type} = 'income' THEN ${schema.transactions.amount}
          ELSE -(${schema.transactions.amount}::bigint)
        END), 0) AS balance
        FROM ${schema.transactions}
        WHERE ${schema.transactions.orgId} = ${organizationId}
          AND ${schema.transactions.status} != 'canceled'
          AND ${schema.transactions.transactionDate} < ${start}
      ), monthly_totals AS (${monthlyTotalsQuery})
      SELECT opening.balance AS opening_balance, monthly_totals.*
      FROM opening
      LEFT JOIN monthly_totals ON TRUE
    `
    : monthlyTotalsQuery

  const { rows }: { rows: MonthlyTransactionRow[] } =
    await db.execute<MonthlyTransactionRow>(query)
  const totalsByMonth = new Map(rows.map((row) => [row.month, row]))
  const monthlyTotals = months.map(({ key, start }) => {
    const totals = totalsByMonth.get(key)

    return {
      date: start,
      incomesInCents: BigInt(totals?.incomes ?? 0n),
      expensesInCents: BigInt(totals?.expenses ?? 0n),
    }
  })

  return {
    openingBalanceInCents: BigInt(rows[0]?.opening_balance ?? 0n),
    monthlyTotals,
  }
}
