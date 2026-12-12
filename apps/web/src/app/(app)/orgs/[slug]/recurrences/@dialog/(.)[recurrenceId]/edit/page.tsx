import { getRecurrence } from '@/http/recurrences/get-recurrence'
import { EditRecurrenceDialog } from './edit-recurrence-dialog'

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

  return <EditRecurrenceDialog recurrence={recurrence} />
}
