import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { BadRequestError } from '../../http/errors/bad-request-error.ts'

interface LeaveOrgOptions {
  organizationId: string
  ownerId: string
  userId: string
}

export async function leaveOrg({
  organizationId,
  ownerId,
  userId,
}: LeaveOrgOptions) {
  if (ownerId === userId) {
    throw new BadRequestError('You cannot leave your own organization')
  }

  await db
    .delete(schema.members)
    .where(
      and(
        eq(schema.members.orgId, organizationId),
        eq(schema.members.userId, userId),
      ),
    )
}
