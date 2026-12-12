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

  return (
    <ContainerContent>
      <ContainerContentHeader>
        <ContainerContentHeading>
          <ContainerContentTitle>Recurrences</ContainerContentTitle>

          <ContainerContentDescription>
            Manage and automate your recurring income and expenses
          </ContainerContentDescription>
        </ContainerContentHeading>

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
      </ContainerContentHeader>

      <RecurrenceView />
    </ContainerContent>
  )
}
