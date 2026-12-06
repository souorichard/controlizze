'use client'

import { useQueries } from '@tanstack/react-query'
import { useOrg } from '@/hooks/use-org'
import { getOverviewMetric } from '@/http/metrics/get-overview-metric'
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
        queryFn: ({ signal }) =>
          getOverviewMetric(org, 'transactions-amount', signal, {
            type: 'income',
          }),
      },
      {
        queryKey: ['metrics', org, 'expenses'],
        queryFn: ({ signal }) =>
          getOverviewMetric(org, 'transactions-amount', signal, {
            type: 'expense',
          }),
      },
      {
        queryKey: ['metrics', org, 'pending-transactions'],
        queryFn: ({ signal }) =>
          getOverviewMetric(org, 'pending-transactions', signal),
      },
      {
        queryKey: ['metrics', org, 'balance'],
        queryFn: ({ signal }) =>
          getOverviewMetric(org, 'transactions-balance', signal),
      },
      {
        queryKey: ['metrics', org, 'transactions-per-month'],
        queryFn: async ({ signal }) =>
          (await getOverviewMetric(org, 'transactions-per-month', signal))
            .transactions,
      },
      {
        queryKey: ['metrics', org, 'top-expense-categories'],
        queryFn: ({ signal }) =>
          getOverviewMetric(org, 'top-expense-categories', signal),
      },
      {
        queryKey: ['metrics', org, 'monthly-balance'],
        queryFn: async ({ signal }) =>
          (await getOverviewMetric(org, 'monthly-balance', signal)).balances,
      },
      {
        queryKey: ['metrics', org, 'recent-transactions'],
        queryFn: async ({ signal }) =>
          (await getOverviewMetric(org, 'recent-transactions', signal))
            .transactions,
      },
    ],
  })

  const isInitialLoading = results.some(
    (query) => query.isLoading && !query.isFetched,
  )
  const isCardLoading = (query: (typeof results)[number]) =>
    isInitialLoading || query.isLoading || (query.isError && query.isFetching)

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
        isLoading={isCardLoading(incomes)}
        isError={incomes.isError}
        refetch={incomes.refetch}
        className="col-span-1"
      />
      <ExpensesCard
        data={expenses.data}
        isLoading={isCardLoading(expenses)}
        isError={expenses.isError}
        refetch={expenses.refetch}
        className="col-span-1"
      />
      <PendingTransactionsCard
        data={pendingTransactions.data}
        isLoading={isCardLoading(pendingTransactions)}
        isError={pendingTransactions.isError}
        refetch={pendingTransactions.refetch}
        className="col-span-1"
      />
      <BalanceCard
        data={balance.data}
        isLoading={isCardLoading(balance)}
        isError={balance.isError}
        refetch={balance.refetch}
        className="col-span-1"
      />

      <TransactionsPerMonthCard
        data={transactionsPerMonth.data}
        isLoading={isCardLoading(transactionsPerMonth)}
        isError={transactionsPerMonth.isError}
        refetch={transactionsPerMonth.refetch}
        className="col-span-full"
      />

      <TopExpenseCategoriesCard
        data={topExpenseCategories.data}
        isLoading={isCardLoading(topExpenseCategories)}
        isError={topExpenseCategories.isError}
        refetch={topExpenseCategories.refetch}
        className="col-span-full lg:col-span-2"
      />
      <MonthlyBalanceCard
        data={monthlyBalance.data}
        isLoading={isCardLoading(monthlyBalance)}
        isError={monthlyBalance.isError}
        refetch={monthlyBalance.refetch}
        className="col-span-full lg:col-span-2"
      />

      <RecentTransactionsCard
        data={recentTransactions.data}
        isLoading={isCardLoading(recentTransactions)}
        isError={recentTransactions.isError}
        className="col-span-full"
      />
    </div>
  )
}
