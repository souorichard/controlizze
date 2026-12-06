import ky from 'ky'
import type { GetMonthlyBalanceMetricsResponse } from './get-monthly-balance-metrics'
import type { GetPendingTransactionsMetricsResponse } from './get-pending-transactions-metrics'
import type { GetRecentTransactionsMetricsResponse } from './get-recent-transactions-metrics'
import type { GetTopExpenseCategoriesMetricsResponse } from './get-top-expense-categories-metrics'
import type { GetTransactionsAmountMetricsResponse } from './get-transactions-amount-metrics'
import type { GetTransactionsBalanceAmountMetricsResponse } from './get-transactions-balance-amount-metrics'
import type { GetTransactionsPerMonthMetricsResponse } from './get-transactions-per-month-metrics'

export interface OverviewMetricResponses {
  'monthly-balance': GetMonthlyBalanceMetricsResponse
  'pending-transactions': GetPendingTransactionsMetricsResponse
  'recent-transactions': GetRecentTransactionsMetricsResponse
  'top-expense-categories': GetTopExpenseCategoriesMetricsResponse
  'transactions-amount': GetTransactionsAmountMetricsResponse
  'transactions-balance': GetTransactionsBalanceAmountMetricsResponse
  'transactions-per-month': GetTransactionsPerMonthMetricsResponse
}

export function getOverviewMetric<Metric extends keyof OverviewMetricResponses>(
  org: string,
  metric: Metric,
  signal: AbortSignal,
  searchParams?: Record<string, string>,
) {
  return ky
    .get(`/api/orgs/${encodeURIComponent(org)}/metrics/${metric}`, {
      signal,
      searchParams,
      retry: 0,
    })
    .json<OverviewMetricResponses[Metric]>()
}
