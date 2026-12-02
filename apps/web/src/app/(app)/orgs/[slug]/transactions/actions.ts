'use server'

import { revalidateTag } from 'next/cache'
import { createTransaction } from '@/http/transactions/create-transaction'
import { deleteTransaction } from '@/http/transactions/delete-transaction'
import { updateTransaction } from '@/http/transactions/update-transaction'
import { actionError } from '@/utils/action-error'
import { getCurrentOrg } from '@/utils/auth'
import type { UpsertTransactionFormData } from './schemas'

export async function createTransactionAction({
  title,
  description,
  type,
  category,
  amount,
  status,
  transactionDate,
}: UpsertTransactionFormData) {
  const currentOrg = await getCurrentOrg()

  try {
    await createTransaction({
      org: currentOrg as string,
      title,
      description,
      type,
      categoryId: category,
      amount: Number(amount),
      status,
      transactionDate,
    })

    revalidateTag(`${currentOrg}/transactions`, 'max')
  } catch (error) {
    await actionError(error)
  }

  return {
    success: true,
    message: 'Successfully created transaction',
  }
}

export async function updateTransactionAction({
  transactionId,
  title,
  description,
  type,
  category,
  amount,
  status,
  transactionDate,
}: UpsertTransactionFormData & { transactionId: string }) {
  const currentOrg = await getCurrentOrg()

  try {
    await updateTransaction({
      org: currentOrg as string,
      transactionId,
      title,
      description,
      type,
      categoryId: category,
      amount: Number(amount),
      status,
      transactionDate,
    })

    revalidateTag(`${currentOrg}/transactions`, 'max')
  } catch (error) {
    await actionError(error)
  }

  return {
    success: true,
    message: 'Successfully updated transaction',
  }
}

export async function deleteTransactionAction({
  transactionId,
}: {
  transactionId: string
}) {
  const currentOrg = await getCurrentOrg()

  try {
    await deleteTransaction({
      org: currentOrg as string,
      transactionId,
    })

    revalidateTag(`${currentOrg}/transactions`, 'max')
  } catch (error) {
    await actionError(error)
  }

  return {
    success: true,
    message: 'Successfully deleted transaction',
  }
}
