import type { OverviewMetricResponses } from '@/http/metrics/get-overview-metric'

export type TransactionsAmount = OverviewMetricResponses['transactions-amount']

export type TransactionsBalanceAmount =
  OverviewMetricResponses['transactions-balance']

export type PendingTransactions =
  OverviewMetricResponses['pending-transactions']

export type TransactionsPerMonth =
  OverviewMetricResponses['transactions-per-month']['transactions']

export type TopExpenseCategories =
  OverviewMetricResponses['top-expense-categories']

export type MonthlyBalance =
  OverviewMetricResponses['monthly-balance']['balances']

export type RecentTransactions =
  OverviewMetricResponses['recent-transactions']['transactions']
