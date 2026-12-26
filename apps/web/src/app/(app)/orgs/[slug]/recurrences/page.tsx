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
import { RecurrenceView } from '@/features/recurrences/components/recurrence-view'
import { requireFinancialAccess } from '@/utils/auth'

export const metadata: Metadata = {
  title: 'Recurrences',
}

interface RecurrencesPageProps {
  params: Promise<{
    slug: string
  }>
}

export default async function RecurrencesPage({
  params,
}: RecurrencesPageProps) {
  const { slug: org } = await params
  const { membership, permissions } = await requireFinancialAccess(
    org,
    'Recurrence',
  )
  const canCreate = permissions.can('create', 'Recurrence')
  const canManageRecurrences = permissions.can('manage', 'Recurrence')

  return (
    <ContainerContent>
      <ContainerContentHeader>
        <ContainerContentHeading>
          <ContainerContentTitle>Recurrences</ContainerContentTitle>

          <ContainerContentDescription>
            Manage your recurring income and expenses
          </ContainerContentDescription>
        </ContainerContentHeading>

        {canCreate && (
          <>
            <Button size="icon" className="md:hidden" asChild>
              <Link href={`/orgs/${org}/recurrences/create`}>
                <Plus className="size-4" />
                <span className="sr-only">New Recurrence</span>
              </Link>
            </Button>

            <Button className="hidden md:inline-flex" asChild>
              <Link href={`/orgs/${org}/recurrences/create`}>
                <Plus className="size-4" />
                <span>New Recurrence</span>
              </Link>
            </Button>
          </>
        )}
      </ContainerContentHeader>

      <RecurrenceView
        canManageRecurrences={canManageRecurrences}
        currentUserId={membership.userId}
      />
    </ContainerContent>
  )
}
