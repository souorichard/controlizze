import { getRecurrence } from '@/http/recurrences/get-recurrence'
import { requireFinancialAccess } from '@/utils/auth'
import { readEditDetail } from '@/utils/read-edit-detail'

export async function getRecurrenceForEdit(org: string, recurrenceId: string) {
  await requireFinancialAccess(org, 'Recurrence', 'update')

  const result = await readEditDetail(() =>
    getRecurrence({ org, recurrenceId }),
  )
  return result?.recurrence ?? null
}
