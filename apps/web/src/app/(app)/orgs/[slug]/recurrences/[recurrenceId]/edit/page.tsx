import type { Metadata } from 'next'
import {
  ContainerContent,
  ContainerContentDescription,
  ContainerContentHeader,
  ContainerContentHeading,
  ContainerContentTitle,
} from '@/components/container'
import { RecurrenceForm } from '@/features/recurrences/components/recurrence-form'
import { getRecurrence } from '@/http/recurrences/get-recurrence'

export const metadata: Metadata = {
  title: 'Edit recurrence',
}

interface EditRecurrencePageProps {
  params: Promise<{
    slug: string
    recurrenceId: string
  }>
}

export default async function EditRecurrencePage({
  params,
}: EditRecurrencePageProps) {
  const { slug: org, recurrenceId } = await params

  const { recurrence } = await getRecurrence({
    org,
    recurrenceId,
  })

  return (
    <ContainerContent reduced>
      <ContainerContentHeader>
        <ContainerContentHeading>
          <ContainerContentTitle>Edit recurrence</ContainerContentTitle>

          <ContainerContentDescription>
            Update your recurrence details and schedule
          </ContainerContentDescription>
        </ContainerContentHeading>
      </ContainerContentHeader>

      <RecurrenceForm recurrence={recurrence} />
    </ContainerContent>
  )
}
