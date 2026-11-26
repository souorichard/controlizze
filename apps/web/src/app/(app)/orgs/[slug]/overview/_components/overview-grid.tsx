'use client'

import { useQueries } from '@tanstack/react-query'
import { useOrg } from '@/hooks/use-org'
import {
  getPendingTransactionsMetricsAction,
  getTopExpenseCategoriesMetricsAction,
  getTransactionsAmountMetricsAction,
  getTransactionsBalanceAmountMetricsAction,
  getTransactionsPerMonthMetricsAction,
} from '../actions'
import { BalanceCard } from './cards/balance-card'
import { ExpensesCard } from './cards/expenses-card'
import { IncomesCard } from './cards/incomes-card'
import { PendingTransactionsCard } from './cards/pending-transactions-card'
import { TopExpenseCategoriesCard } from './cards/top-expense-categories'
import { TransactionsPerMonthCard } from './cards/transactions-per-month-card'

export function OverviewGrid() {
  const org = useOrg()

  const results = useQueries({
    queries: [
      {
        queryKey: ['metrics', org, 'incomes'],
        queryFn: () => getTransactionsAmountMetricsAction({ type: 'INCOME' }),
      },
      {
        queryKey: ['metrics', org, 'expenses'],
        queryFn: () => getTransactionsAmountMetricsAction({ type: 'EXPENSE' }),
      },
      {
        queryKey: ['metrics', org, 'pending-transactions'],
        queryFn: () => getPendingTransactionsMetricsAction(),
      },
      {
        queryKey: ['metrics', org, 'balance'],
        queryFn: () => getTransactionsBalanceAmountMetricsAction(),
      },
      {
        queryKey: ['metrics', org, 'transactions-per-month'],
        queryFn: () => getTransactionsPerMonthMetricsAction(),
      },
      {
        queryKey: ['metrics', org, 'top-expense-categories'],
        queryFn: () => getTopExpenseCategoriesMetricsAction(),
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
  ] = results

  return (
    <div className="grid items-center gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
      <IncomesCard
        data={incomes.data}
        isLoading={isLoading}
        isError={incomes.isError}
        className="col-span-1"
      />
      <ExpensesCard
        data={expenses.data}
        isLoading={isLoading}
        isError={expenses.isError}
        className="col-span-1"
      />
      <PendingTransactionsCard
        data={pendingTransactions.data}
        isLoading={isLoading}
        isError={pendingTransactions.isError}
        className="col-span-1"
      />
      <BalanceCard
        data={balance.data}
        isLoading={isLoading}
        isError={balance.isError}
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
        refetch={transactionsPerMonth.refetch}
        className="col-span-full lg:col-span-2"
      />
      {/* <MonthlyBalanceCard className="col-span-full lg:col-span-2" /> */}
    </div>
  )
}
