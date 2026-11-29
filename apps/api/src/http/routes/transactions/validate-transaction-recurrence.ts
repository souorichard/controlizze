import { and, eq } from 'drizzle-orm'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { BadRequestError } from '../../errors/bad-request-error.ts'

export async function validateTransactionRecurrence(
  recurrenceId: string | null | undefined,
  orgId: string,
) {
  if (recurrenceId === null || recurrenceId === undefined) return

  const [recurrence] = await db
    .select({ id: schema.recurrences.id })
    .from(schema.recurrences)
    .where(
      and(
        eq(schema.recurrences.id, recurrenceId),
        eq(schema.recurrences.orgId, orgId),
      ),
    )
    .limit(1)

  if (!recurrence) {
    throw new BadRequestError('Recurrence not found')
  }
}
