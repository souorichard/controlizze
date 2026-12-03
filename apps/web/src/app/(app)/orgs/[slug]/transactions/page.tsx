import { Plus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ContainerContent,
  ContainerContentDescription,
  ContainerContentHeader,
  ContainerContentHeading,
  ContainerContentTitle,
} from '@/components/container'
import { Button } from '@/components/ui/button'
import { TransactionView } from '@/features/transactions/components/transaction-view'

export const metadata: Metadata = {
  title: 'Transactions',
}

export default function TransactionsPage() {
  return (
    <ContainerContent>
      <ContainerContentHeader>
        <ContainerContentHeading>
          <ContainerContentTitle>Transactions</ContainerContentTitle>

          <ContainerContentDescription>
            Transform financial data into smarter decisions
          </ContainerContentDescription>
        </ContainerContentHeading>

        <Button asChild>
          <Link href="/create-transaction">
            <Plus className="size-4" />
            New Transaction
          </Link>
        </Button>
      </ContainerContentHeader>

      <TransactionView />
    </ContainerContent>
  )
}
