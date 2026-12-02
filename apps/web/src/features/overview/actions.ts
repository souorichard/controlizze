'use server'

import { getMonthlyBalanceMetrics } from '@/http/metrics/get-monthly-balance-metrics'
import { getPendingTransactionsMetrics } from '@/http/metrics/get-pending-transactions-metrics'
import { getRecentTransactionsMetrics } from '@/http/metrics/get-recent-transactions-metrics'
import { getTopExpenseCategoriesMetrics } from '@/http/metrics/get-top-expense-categories-metrics'
import { getTransactionsAmountMetrics } from '@/http/metrics/get-transactions-amount-metrics'
import { getTransactionsBalanceAmountMetrics } from '@/http/metrics/get-transactions-balance-amount-metrics'
import { getTransactionsPerMonthMetrics } from '@/http/metrics/get-transactions-per-month-metrics'
import type { TransactionType } from '@/interfaces/transaction'
import { getCurrentOrg } from '@/utils/auth'

interface GetTransactionsAmountMetricsActionProps {
  type: TransactionType
  accumulated?: boolean
}

export async function getTransactionsAmountMetricsAction({
  type,
  accumulated,
}: GetTransactionsAmountMetricsActionProps) {
  const currentOrg = await getCurrentOrg()

  const expenses = await getTransactionsAmountMetrics({
    org: currentOrg as string,
    type,
    accumulated,
  })

  return {
    amount: expenses.amount,
    diffFromLastMonth: expenses.diffFromLastMonth,
  }
}

export async function getPendingTransactionsMetricsAction() {
  const currentOrg = await getCurrentOrg()

  const transactions = await getPendingTransactionsMetrics({
    org: currentOrg as string,
  })

  return {
    amount: transactions.amount,
    count: transactions.count,
  }
}

export async function getTransactionsBalanceAmountMetricsAction() {
  const currentOrg = await getCurrentOrg()

  const balance = await getTransactionsBalanceAmountMetrics({
    org: currentOrg as string,
  })

  return {
    amount: balance.amount,
    diffFromLastMonth: balance.diffFromLastMonth,
  }
}

interface GetTransactionsPerMonthMetricsActionProps {
  months?: string
}

export async function getTransactionsPerMonthMetricsAction({
  months,
}: GetTransactionsPerMonthMetricsActionProps = {}) {
  const currentOrg = await getCurrentOrg()

  const { transactions } = await getTransactionsPerMonthMetrics({
    org: currentOrg as string,
    months,
  })

  return transactions
}

export async function getTopExpenseCategoriesMetricsAction() {
  const currentOrg = await getCurrentOrg()

  const { categories, totalAmount } = await getTopExpenseCategoriesMetrics({
    org: currentOrg as string,
  })

  return {
    categories,
    totalAmount,
  }
}

export async function getMonthlyBalanceMetricsAction() {
  const currentOrg = await getCurrentOrg()

  const { balances } = await getMonthlyBalanceMetrics({
    org: currentOrg as string,
  })

  return balances
}

export async function getRecentTransactionsMetricsAction() {
  const currentOrg = await getCurrentOrg()

  const { transactions } = await getRecentTransactionsMetrics({
    org: currentOrg as string,
  })

  return transactions
}
