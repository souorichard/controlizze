import { requireFinancialAccess } from '@/utils/auth'
import { CreateRecurrenceDialog } from './create-recurrence-dialog'

export default async function CreateRecurrencePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  await requireFinancialAccess(slug, 'Recurrence', 'create')

  return <CreateRecurrenceDialog />
}
