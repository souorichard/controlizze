import type { Metadata } from 'next'
import {
  ContainerContent,
  ContainerContentDescription,
  ContainerContentHeader,
  ContainerContentHeading,
  ContainerContentTitle,
} from '@/components/container'
import { TransactionForm } from '@/features/transactions/components/transaction-form'

export const metadata: Metadata = {
  title: 'Create transaction',
}

export default function CreateTransactionPage() {
  return (
    <ContainerContent reduced>
      <ContainerContentHeader>
        <ContainerContentHeading>
          <ContainerContentTitle>Create transaction</ContainerContentTitle>

          <ContainerContentDescription>
            Let's get your transaction set up. It only takes a minute
          </ContainerContentDescription>
        </ContainerContentHeading>
      </ContainerContentHeader>

      <TransactionForm />
    </ContainerContent>
  )
}
