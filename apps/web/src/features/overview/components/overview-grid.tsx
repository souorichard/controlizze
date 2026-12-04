'use client'

import { useQueries } from '@tanstack/react-query'
import { useOrg } from '@/hooks/use-org'
import {
  getMonthlyBalanceMetricsAction,
  getPendingTransactionsMetricsAction,
  getRecentTransactionsMetricsAction,
  getTopExpenseCategoriesMetricsAction,
  getTransactionsAmountMetricsAction,
  getTransactionsBalanceAmountMetricsAction,
  getTransactionsPerMonthMetricsAction,
} from '../actions'
import { BalanceCard } from './cards/balance-card'
import { ExpensesCard } from './cards/expenses-card'
import { IncomesCard } from './cards/incomes-card'
import { MonthlyBalanceCard } from './cards/monthly-balance-card'
import { PendingTransactionsCard } from './cards/pending-transactions-card'
import { RecentTransactionsCard } from './cards/recent-transactions-card'
import { TopExpenseCategoriesCard } from './cards/top-expense-categories-card'
import { TransactionsPerMonthCard } from './cards/transactions-per-month-card'

export function OverviewGrid() {
  const org = useOrg()

  const results = useQueries({
    queries: [
      {
        queryKey: ['metrics', org, 'incomes'],
        queryFn: () =>
          getTransactionsAmountMetricsAction(org, { type: 'income' }),
      },
      {
        queryKey: ['metrics', org, 'expenses'],
        queryFn: () =>
          getTransactionsAmountMetricsAction(org, { type: 'expense' }),
      },
      {
        queryKey: ['metrics', org, 'pending-transactions'],
        queryFn: () => getPendingTransactionsMetricsAction(org),
      },
      {
        queryKey: ['metrics', org, 'balance'],
        queryFn: () => getTransactionsBalanceAmountMetricsAction(org),
      },
      {
        queryKey: ['metrics', org, 'transactions-per-month'],
        queryFn: () => getTransactionsPerMonthMetricsAction(org),
      },
      {
        queryKey: ['metrics', org, 'top-expense-categories'],
        queryFn: () => getTopExpenseCategoriesMetricsAction(org),
      },
      {
        queryKey: ['metrics', org, 'monthly-balance'],
        queryFn: () => getMonthlyBalanceMetricsAction(org),
      },
      {
        queryKey: ['metrics', org, 'recent-transactions'],
        queryFn: () => getRecentTransactionsMetricsAction(org),
      },
    ],
  })

  const isLoading = results.some((query) => query.isLoading)

  const [
    incomes,
    expenses,
    pendingTransactions,
    balance,
    transactionsPerMonth,
    topExpenseCategories,
    monthlyBalance,
    recentTransactions,
  ] = results

  return (
    <div className="grid items-center gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
      <IncomesCard
        data={incomes.data}
        isLoading={isLoading}
        isError={incomes.isError}
        refetch={incomes.refetch}
        className="col-span-1"
      />
      <ExpensesCard
        data={expenses.data}
        isLoading={isLoading}
        isError={expenses.isError}
        refetch={expenses.refetch}
        className="col-span-1"
      />
      <PendingTransactionsCard
        data={pendingTransactions.data}
        isLoading={isLoading}
        isError={pendingTransactions.isError}
        refetch={pendingTransactions.refetch}
        className="col-span-1"
      />
      <BalanceCard
        data={balance.data}
        isLoading={isLoading}
        isError={balance.isError}
        refetch={balance.refetch}
        className="col-span-1"
      />

      <TransactionsPerMonthCard
        data={transactionsPerMonth.data}
        isLoading={isLoading}
        isError={transactionsPerMonth.isError}
        refetch={transactionsPerMonth.refetch}
        className="col-span-full"
      />

      <TopExpenseCategoriesCard
        data={topExpenseCategories.data}
        isLoading={isLoading}
        isError={topExpenseCategories.isError}
        refetch={topExpenseCategories.refetch}
        className="col-span-full lg:col-span-2"
      />
      <MonthlyBalanceCard
        data={monthlyBalance.data}
        isLoading={isLoading}
        isError={monthlyBalance.isError}
        refetch={monthlyBalance.refetch}
        className="col-span-full lg:col-span-2"
      />

      <RecentTransactionsCard
        data={recentTransactions.data}
        isLoading={isLoading}
        isError={recentTransactions.isError}
        className="col-span-full"
      />
    </div>
  )
}
