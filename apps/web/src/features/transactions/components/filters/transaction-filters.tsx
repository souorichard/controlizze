import { CategorySelect } from '@/components/selects/category-select'
import { StatusSelect } from '@/components/selects/status-select'
import { TypeSelect } from '@/components/selects/type-select'
import { TransactionTitleFilter } from './transaction-title-filter'

export function TransactionFilters() {
  return (
    <div className="flex items-center gap-3">
      <TransactionTitleFilter />

      <TypeSelect className="w-60" includeAll />

      <CategorySelect className="w-96" includeAll />

      <StatusSelect className="w-60" includeAll />
    </div>
  )
}
