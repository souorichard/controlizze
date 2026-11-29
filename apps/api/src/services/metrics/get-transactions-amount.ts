import {
  getTransactionAmountTotals,
  type TransactionAmountOptions,
} from './get-transaction-amount-totals.ts'

export async function getTransactionsAmount(
  organizationId: string,
  options: TransactionAmountOptions,
) {
  const totals = await getTransactionAmountTotals(organizationId, options)
  const amounts = totals.get(options.type)
  const totalAmount = amounts?.totalAmount ?? 0n
  const totalLastMonthAmount = amounts?.totalLastMonthAmount ?? 0n

  const diffFromLastMonth =
    totalLastMonthAmount > 0n
      ? (Number(totalAmount - totalLastMonthAmount) /
          Number(totalLastMonthAmount)) *
        100
      : null

  return {
    amountInCents: totalAmount,
    diffFromLastMonth:
      diffFromLastMonth !== null ? Number(diffFromLastMonth.toFixed(1)) : null,
  }
}
