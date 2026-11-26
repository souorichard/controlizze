import type {
  getPendingTransactionsMetricsAction,
  getTopExpenseCategoriesMetricsAction,
  getTransactionsAmountMetricsAction,
  getTransactionsBalanceAmountMetricsAction,
  getTransactionsPerMonthMetricsAction,
} from './actions'

export type TransactionsAmount = Awaited<
  ReturnType<typeof getTransactionsAmountMetricsAction>
>

export type TransactionsBalanceAmount = Awaited<
  ReturnType<typeof getTransactionsBalanceAmountMetricsAction>
>

export type PendingTransactions = Awaited<
  ReturnType<typeof getPendingTransactionsMetricsAction>
>

export type TransactionsPerMonth = Awaited<
  ReturnType<typeof getTransactionsPerMonthMetricsAction>
>

export type TopExpenseCategories = Awaited<
  ReturnType<typeof getTopExpenseCategoriesMetricsAction>
>
