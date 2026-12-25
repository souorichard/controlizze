import type { Metadata } from 'next'
import {
  ContainerContent,
  ContainerContentDescription,
  ContainerContentHeader,
  ContainerContentHeading,
  ContainerContentTitle,
} from '@/components/container'
import { TransactionForm } from '@/features/transactions/components/transaction-form'
import { requireFinancialAccess } from '@/utils/auth'

export const metadata: Metadata = {
  title: 'Create transaction',
}

export default async function CreateTransactionPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  await requireFinancialAccess(slug, 'Transaction', 'create')

  return (
    <ContainerContent reduced>
      <ContainerContentHeader>
        <ContainerContentHeading>
          <ContainerContentTitle>Create transaction</ContainerContentTitle>

          <ContainerContentDescription>
            Record a new income or expense
          </ContainerContentDescription>
        </ContainerContentHeading>
      </ContainerContentHeader>

      <TransactionForm />
    </ContainerContent>
  )
}
