import type { Metadata } from 'next'
import {
  ContainerContent,
  ContainerContentDescription,
  ContainerContentHeader,
  ContainerContentHeading,
  ContainerContentTitle,
} from '@/components/container'
import { RecurrenceForm } from '@/features/recurrences/components/recurrence-form'
import { requireFinancialAccess } from '@/utils/auth'

export const metadata: Metadata = {
  title: 'Create recurrence',
}

export default async function CreateRecurrencePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  await requireFinancialAccess(slug, 'Recurrence', 'create')

  return (
    <ContainerContent reduced>
      <ContainerContentHeader>
        <ContainerContentHeading>
          <ContainerContentTitle>Create recurrence</ContainerContentTitle>

          <ContainerContentDescription>
            Schedule recurring income or expenses
          </ContainerContentDescription>
        </ContainerContentHeading>
      </ContainerContentHeader>

      <RecurrenceForm />
    </ContainerContent>
  )
}
