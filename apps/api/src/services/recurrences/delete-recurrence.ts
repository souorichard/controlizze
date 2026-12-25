import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { NotFoundError } from '../../http/errors/not-found-error.ts'
import { lockFinancialOrganization } from '../orgs/lock-financial-organization.ts'
import { requireRecurrenceWriteAccess } from './require-recurrence-write-access.ts'

interface DeleteRecurrenceOptions {
  organizationId: string
  recurrenceId: string
  userId: string
}

export async function deleteRecurrence({
  organizationId,
  recurrenceId,
  userId,
}: DeleteRecurrenceOptions) {
  const target = and(
    eq(schema.recurrences.id, recurrenceId),
    eq(schema.recurrences.orgId, organizationId),
  )
  await db.transaction(async (tx) => {
    const { role } = await lockFinancialOrganization(tx, {
      organizationId,
      userId,
    })
    requireRecurrenceWriteAccess(userId, role, 'delete')

    const [recurrence] = await tx
      .select({
        id: schema.recurrences.id,
      })
      .from(schema.recurrences)
      .where(target)
      .for('update')

    if (!recurrence) {
      throw new NotFoundError('Recurrence not found')
    }

    await tx.delete(schema.recurrences).where(target)
  })
}
