import { type Role, recurrenceSchema } from '@controlizze/rbac'
import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { ForbiddenError } from '../../http/errors/forbidden-error.ts'
import { NotFoundError } from '../../http/errors/not-found-error.ts'
import { getUserPermissions } from '../../utils/get-user-permissions.ts'
import { lockFinancialOrganization } from '../orgs/lock-financial-organization.ts'

interface DeleteRecurrenceOptions {
  organizationId: string
  recurrenceId: string
  userId: string
  role: Role
}

export async function deleteRecurrence({
  organizationId,
  recurrenceId,
  userId,
  role,
}: DeleteRecurrenceOptions) {
  const { cannot } = getUserPermissions(userId, role)
  const target = and(
    eq(schema.recurrences.id, recurrenceId),
    eq(schema.recurrences.orgId, organizationId),
  )
  await db.transaction(async (tx) => {
    await lockFinancialOrganization(tx, { organizationId, userId })
    const [recurrence] = await tx
      .select({
        id: schema.recurrences.id,
        ownerId: schema.recurrences.ownerId,
      })
      .from(schema.recurrences)
      .where(target)
      .for('update')

    if (!recurrence) {
      throw new NotFoundError('Recurrence not found')
    }

    if (cannot('delete', recurrenceSchema.parse(recurrence))) {
      throw new ForbiddenError(
        'You do not have permission to delete this recurrence',
      )
    }

    await tx.delete(schema.recurrences).where(target)
  })
}
