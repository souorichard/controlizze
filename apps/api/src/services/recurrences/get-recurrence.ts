import { and, eq } from 'drizzle-orm'
import { schema } from '../../db/schema/index.ts'
import { NotFoundError } from '../../http/errors/not-found-error.ts'
import {
  selectRecurrencesWithRelations,
  withScheduleStatus,
} from './recurrences-with-relations.ts'

interface GetRecurrenceOptions {
  organizationId: string
  recurrenceId: string
}

export async function getRecurrence({
  organizationId,
  recurrenceId,
}: GetRecurrenceOptions) {
  const [recurrence] = await selectRecurrencesWithRelations()
    .where(
      and(
        eq(schema.recurrences.orgId, organizationId),
        eq(schema.recurrences.id, recurrenceId),
      ),
    )
    .limit(1)

  if (!recurrence) {
    throw new NotFoundError('Recurrence not found')
  }

  return withScheduleStatus(recurrence)
}
