'use client'

import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'next/navigation'
import { useOrg } from '@/hooks/use-org'
import { getTransactionsFilter } from '@/utils/filters'
import { getTransactionsAction } from '../actions'
import { TransactionFilters } from './filters/transaction-filters'
import { TransactionList } from './transaction-list'

export function TransactionView() {
  const org = useOrg()
  const searchParams = useSearchParams()

  const filters = getTransactionsFilter(searchParams)

  const { data, isLoading, isError } = useQuery({
    queryKey: ['transactions', org, filters],
    queryFn: () => getTransactionsAction(filters),
  })

  return (
    <div className="space-y-3">
      <TransactionFilters />

      <TransactionList
        transactions={data?.transactions}
        isLoading={isLoading}
        isError={isError}
      />
    </div>
  )
}
