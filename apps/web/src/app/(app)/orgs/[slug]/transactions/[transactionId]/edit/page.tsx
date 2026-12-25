import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import {
  ContainerContent,
  ContainerContentDescription,
  ContainerContentHeader,
  ContainerContentHeading,
  ContainerContentTitle,
} from '@/components/container'
import { TransactionForm } from '@/features/transactions/components/transaction-form'
import { getTransactionForEdit } from '@/features/transactions/get-transaction-for-edit'

export const metadata: Metadata = {
  title: 'Edit transaction',
}

interface EditTransactionPageProps {
  params: Promise<{
    slug: string
    transactionId: string
  }>
}

export default async function EditTransactionPage({
  params,
}: EditTransactionPageProps) {
  const { slug: org, transactionId } = await params

  const transaction = await getTransactionForEdit(org, transactionId)
  if (!transaction) notFound()

  return (
    <ContainerContent reduced>
      <ContainerContentHeader>
        <ContainerContentHeading>
          <ContainerContentTitle>Edit transaction</ContainerContentTitle>

          <ContainerContentDescription>
            Update your transaction details
          </ContainerContentDescription>
        </ContainerContentHeading>
      </ContainerContentHeader>

      <TransactionForm transaction={transaction} />
    </ContainerContent>
  )
}
