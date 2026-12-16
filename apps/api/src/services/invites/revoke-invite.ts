import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { NotFoundError } from '../../http/errors/not-found-error.ts'

interface RevokeInviteOptions {
  organizationId: string
  inviteId: string
}

export async function revokeInvite({
  organizationId,
  inviteId,
}: RevokeInviteOptions) {
  const { invites } = schema
  const target = and(
    eq(invites.orgId, organizationId),
    eq(invites.id, inviteId),
  )
  const [invite] = await db
    .select({ id: invites.id })
    .from(invites)
    .where(target)
    .limit(1)

  if (!invite) {
    throw new NotFoundError('Invite not found')
  }

  await db.delete(invites).where(target)
}
