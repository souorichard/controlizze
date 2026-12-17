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
import { getOrganizationAccess } from '@/utils/auth'

export const metadata: Metadata = {
  title: 'Transactions',
}

interface TransactionsPageProps {
  params: Promise<{
    slug: string
  }>
}

export default async function TransactionsPage({
  params,
}: TransactionsPageProps) {
  const { slug: org } = await params
  const { membership } = await getOrganizationAccess(org)

  return (
    <ContainerContent>
      <ContainerContentHeader>
        <ContainerContentHeading>
          <ContainerContentTitle>Transactions</ContainerContentTitle>

          <ContainerContentDescription>
            Transform financial data into smarter decisions
          </ContainerContentDescription>
        </ContainerContentHeading>

        <Button size="icon" className="md:hidden" asChild>
          <Link href={`/orgs/${org}/transactions/create`}>
            <Plus className="size-4" />
            <span className="sr-only">New Transaction</span>
          </Link>
        </Button>

        <Button className="hidden md:inline-flex" asChild>
          <Link href={`/orgs/${org}/transactions/create`}>
            <Plus className="size-4" />
            <span>New Transaction</span>
          </Link>
        </Button>
      </ContainerContentHeader>

      <TransactionView
        actor={{ id: membership.userId, role: membership.role }}
      />
    </ContainerContent>
  )
}
