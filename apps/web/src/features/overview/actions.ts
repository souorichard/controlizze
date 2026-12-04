'use server'

import { getMonthlyBalanceMetrics } from '@/http/metrics/get-monthly-balance-metrics'
import { getPendingTransactionsMetrics } from '@/http/metrics/get-pending-transactions-metrics'
import { getRecentTransactionsMetrics } from '@/http/metrics/get-recent-transactions-metrics'
import { getTopExpenseCategoriesMetrics } from '@/http/metrics/get-top-expense-categories-metrics'
import { getTransactionsAmountMetrics } from '@/http/metrics/get-transactions-amount-metrics'
import { getTransactionsBalanceAmountMetrics } from '@/http/metrics/get-transactions-balance-amount-metrics'
import { getTransactionsPerMonthMetrics } from '@/http/metrics/get-transactions-per-month-metrics'
import type { TransactionType } from '@/interfaces/transaction'

interface GetTransactionsAmountMetricsActionProps {
  type: TransactionType
  accumulated?: boolean
}

export async function getTransactionsAmountMetricsAction(
  org: string,
  { type, accumulated }: GetTransactionsAmountMetricsActionProps,
) {
  const expenses = await getTransactionsAmountMetrics({
    org,
    type,
    accumulated,
  })

  return {
    amount: expenses.amount,
    diffFromLastMonth: expenses.diffFromLastMonth,
  }
}

export async function getPendingTransactionsMetricsAction(org: string) {
  const transactions = await getPendingTransactionsMetrics({
    org,
  })

  return {
    amount: transactions.amount,
    count: transactions.count,
  }
}

export async function getTransactionsBalanceAmountMetricsAction(org: string) {
  const balance = await getTransactionsBalanceAmountMetrics({
    org,
  })

  return {
    amount: balance.amount,
    diffFromLastMonth: balance.diffFromLastMonth,
  }
}

interface GetTransactionsPerMonthMetricsActionProps {
  months?: string
}

export async function getTransactionsPerMonthMetricsAction(
  org: string,
  { months }: GetTransactionsPerMonthMetricsActionProps = {},
) {
  const { transactions } = await getTransactionsPerMonthMetrics({
    org,
    months,
  })

  return transactions
}

export async function getTopExpenseCategoriesMetricsAction(org: string) {
  const { categories, totalAmount } = await getTopExpenseCategoriesMetrics({
    org,
  })

  return {
    categories,
    totalAmount,
  }
}

export async function getMonthlyBalanceMetricsAction(org: string) {
  const { balances } = await getMonthlyBalanceMetrics({
    org,
  })

  return balances
}

export async function getRecentTransactionsMetricsAction(org: string) {
  const { transactions } = await getRecentTransactionsMetrics({
    org,
  })

  return transactions
}
