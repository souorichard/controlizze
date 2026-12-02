'use server'

import { getTransactions } from '@/http/transactions/get-transactions'
import type { TransactionFilters } from '@/interfaces/transaction-filters'
import { getCurrentOrg } from '@/utils/auth'

export async function getTransactionsAction({
  page,
  perPage,
  title,
  type,
  category,
  status,
  startDate,
  endDate,
}: TransactionFilters) {
  const currentOrg = await getCurrentOrg()

  const { transactions, meta } = await getTransactions({
    org: currentOrg as string,
    filters: {
      page: page === undefined ? undefined : Number(page),
      perPage: perPage === undefined ? undefined : Number(perPage),
      title,
      type,
      categorySlug: category,
      status,
      startDate,
      endDate,
    },
  })

  return {
    transactions,
    meta,
  }
}
