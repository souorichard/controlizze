import { getMetricsMonthPeriod } from './get-metrics-month-period.ts'
import { getMonthlyTransactionTotals } from './get-monthly-transaction-totals.ts'

export async function getMonthlyBalance(
  organizationId: string,
  months: number,
) {
  const period = getMetricsMonthPeriod(months)
  const { openingBalanceInCents, monthlyTotals } =
    await getMonthlyTransactionTotals({
      organizationId,
      period,
      includeOpeningBalance: true,
    })
  let balanceInCents = openingBalanceInCents

  return monthlyTotals.map(({ date, incomesInCents, expensesInCents }) => {
    balanceInCents += incomesInCents - expensesInCents

    return { date, balanceInCents }
  })
}
