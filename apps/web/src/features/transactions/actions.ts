'use server'

import { createTransaction } from '@/http/transactions/create-transaction'
import { deleteTransaction } from '@/http/transactions/delete-transaction'
import { getTransactions } from '@/http/transactions/get-transactions'
import { updateTransaction } from '@/http/transactions/update-transaction'
import { updateTransactionStatus } from '@/http/transactions/update-transaction-status'
import type { ActionResponse } from '@/interfaces/action'
import type { TransactionStatus } from '@/interfaces/transaction'
import type { TransactionFilters } from '@/interfaces/transaction-filters'
import { actionError } from '@/utils/action-error'
import type { TransactionData } from './schemas'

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
  }: TransactionData,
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

export async function updateTransactionAction(
  org: string,
  transactionId: string,
  {
    title,
    description,
    type,
    category,
    amount,
    status,
    transactionDate,
  }: TransactionData,
): Promise<ActionResponse> {
  try {
    await updateTransaction({
      org,
      transactionId,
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
    message: 'Successfully updated transaction',
  }
}

export async function updateTransactionStatusAction(
  org: string,
  transactionId: string,
  status: TransactionStatus,
): Promise<ActionResponse> {
  try {
    await updateTransactionStatus({ org, transactionId, status })
  } catch (error) {
    return await actionError(error)
  }

  return {
    success: true,
    message: 'Successfully updated transaction status',
  }
}

export async function deleteTransactionAction(
  org: string,
  transactionId: string,
): Promise<ActionResponse> {
  try {
    await deleteTransaction({
      org,
      transactionId,
    })
  } catch (error) {
    return await actionError(error)
  }

  return {
    success: true,
    message: 'Successfully deleted transaction',
  }
}
