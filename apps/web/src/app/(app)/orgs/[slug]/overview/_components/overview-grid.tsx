import { BalanceCard } from './cards/balance-card'
import { ExpensesCard } from './cards/expenses-card'
import { IncomesCard } from './cards/incomes-card'
import { PendingTransactionsCard } from './cards/pending-transactions-card'

export function OverviewGrid() {
  return (
    <div className="grid items-center gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
      <IncomesCard className="col-span-1" />
      <ExpensesCard className="col-span-1" />
      <PendingTransactionsCard className="col-span-1" />
      <BalanceCard className="col-span-1" />
      {/* <TransactionsPerPeriodCard className="col-span-full" /> */}
      {/* <BalanceEvolutionCard className="col-span-full" /> */}
      {/* <TopExpenseCategoriesCard className="col-span-full lg:col-span-2" /> */}
      {/* <MonthlyExpensesCard className="col-span-full lg:col-span-2" /> */}
    </div>
  )
}
