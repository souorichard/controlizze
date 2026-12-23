import type { Metadata } from 'next'
import {
  ContainerContent,
  ContainerContentDescription,
  ContainerContentHeader,
  ContainerContentHeading,
  ContainerContentTitle,
} from '@/components/container'
import { RecurrenceForm } from '@/features/recurrences/components/recurrence-form'

export const metadata: Metadata = {
  title: 'Create recurrence',
}

export default function CreateRecurrencePage() {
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
