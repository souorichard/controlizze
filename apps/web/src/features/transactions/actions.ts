'use server'

import { createTransaction } from '@/http/transactions/create-transaction'
import { getTransactions } from '@/http/transactions/get-transactions'
import type { ActionResponse } from '@/interfaces/action'
import type { TransactionFilters } from '@/interfaces/transaction-filters'
import { actionError } from '@/utils/action-error'
import type { CreateTransactionData } from './schemas'

export async function createTransactionAction(
  org: string,
  {
    title,
    description,
    type,
    category,
    amount,
    status,
    transactionDate,
  }: CreateTransactionData,
): Promise<ActionResponse> {
  try {
    await createTransaction({
      org,
      title,
      description,
      type,
      categoryId: category,
      amount,
      status,
      transactionDate,
    })
  } catch (error) {
    return await actionError(error)
  }

  return {
    success: true,
    message: 'Successfully created transaction',
  }
}

export async function getTransactionsAction(
  org: string,
  {
    page,
    perPage,
    title,
    type,
    category,
    status,
    startDate,
    endDate,
  }: TransactionFilters,
) {
  const { transactions, meta } = await getTransactions({
    org,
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
