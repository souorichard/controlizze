import { EditDetailNotFoundDialog } from '@/components/edit-detail-not-found-dialog'
import { getRecurrenceForEdit } from '@/features/recurrences/get-recurrence-for-edit'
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

  const recurrence = await getRecurrenceForEdit(org, recurrenceId)
  if (!recurrence)
    return <EditDetailNotFoundDialog title="Recurrence not found" />

  return <EditRecurrenceDialog recurrence={recurrence} />
}
