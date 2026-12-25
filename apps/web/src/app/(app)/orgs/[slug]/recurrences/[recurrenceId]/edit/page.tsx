import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import {
  ContainerContent,
  ContainerContentDescription,
  ContainerContentHeader,
  ContainerContentHeading,
  ContainerContentTitle,
} from '@/components/container'
import { RecurrenceForm } from '@/features/recurrences/components/recurrence-form'
import { getRecurrenceForEdit } from '@/features/recurrences/get-recurrence-for-edit'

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

  const recurrence = await getRecurrenceForEdit(org, recurrenceId)
  if (!recurrence) notFound()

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
