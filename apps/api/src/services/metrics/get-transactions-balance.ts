import { getTransactionAmountTotals } from './get-transaction-amount-totals.ts'

export async function getTransactionsBalance(organizationId: string) {
  const totals = await getTransactionAmountTotals(organizationId, {
    accumulated: true,
  })
  const income = totals.get('income')
  const expense = totals.get('expense')
  const totalBalanceAmount =
    (income?.totalAmount ?? 0n) - (expense?.totalAmount ?? 0n)
  const totalBalanceLastMonthAmount =
    (income?.totalLastMonthAmount ?? 0n) - (expense?.totalLastMonthAmount ?? 0n)

  const diffFromLastMonth =
    totalBalanceLastMonthAmount !== 0n
      ? (Number(totalBalanceAmount - totalBalanceLastMonthAmount) /
          Math.abs(Number(totalBalanceLastMonthAmount))) *
        100
      : null

  return {
    amountInCents: totalBalanceAmount,
    diffFromLastMonth:
      diffFromLastMonth !== null ? Number(diffFromLastMonth.toFixed(1)) : null,
  }
}
