import type { Metadata } from 'next'
import {
  ContainerContent,
  ContainerContentDescription,
  ContainerContentHeader,
  ContainerContentHeading,
  ContainerContentTitle,
} from '@/components/container'
import { TransactionForm } from '@/features/transactions/components/transaction-form'
import { getTransaction } from '@/http/transactions/get-transaction'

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

  const { transaction } = await getTransaction({
    org,
    transactionId,
  })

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
