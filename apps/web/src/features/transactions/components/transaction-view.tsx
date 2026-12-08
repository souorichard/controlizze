'use client'

import { useQuery } from '@tanstack/react-query'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Pagination } from '@/components/pagination'
import { useOrg } from '@/hooks/use-org'
import { getTransactionFilters } from '@/utils/filters'
import { getTransactionsAction } from '../actions'
import { TransactionFilters } from './filters/transaction-filters'
import { TransactionList } from './transaction-list'

export function TransactionView() {
  const org = useOrg()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const filters = getTransactionFilters(searchParams)

  const { data, isLoading, isError } = useQuery({
    queryKey: ['transactions', org, filters],
    queryFn: () => getTransactionsAction(org, filters),
  })

  function handlePageChange(page: number) {
    const params = new URLSearchParams(searchParams.toString())

    if (page === 1) {
      params.delete('page')
    } else {
      params.set('page', String(page))
    }

    const query = params.toString()

    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    })
  }

  return (
    <div className="space-y-3">
      <TransactionFilters />

      <div className="space-y-2">
        <TransactionList
          transactions={data?.transactions}
          isLoading={isLoading}
          isError={isError}
        />

        {!isLoading && !isError && data && (
          <Pagination
            page={Number(filters.page)}
            perPage={Number(filters.perPage)}
            total={data.meta.total}
            onPageChange={handlePageChange}
          />
        )}
      </div>
    </div>
  )
}
