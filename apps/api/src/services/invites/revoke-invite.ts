import { inviteSchema } from '@controlizze/rbac'
import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { ForbiddenError } from '../../http/errors/forbidden-error.ts'
import { NotFoundError } from '../../http/errors/not-found-error.ts'
import {
  getOrganizationActor,
  type OrganizationActorOptions,
} from '../orgs/get-organization-actor.ts'

interface RevokeInviteOptions extends OrganizationActorOptions {
  inviteId: string
}

export async function revokeInvite({
  inviteId,
  ...actor
}: RevokeInviteOptions) {
  const { invites } = schema
  await db.transaction(async (tx) => {
    const { organization, permissions } = await getOrganizationActor(tx, actor)
    if (permissions.cannot('revoke', 'Invite')) {
      throw new ForbiddenError('You do not have permission to revoke invites')
    }
    const target = and(
      eq(invites.orgId, organization.id),
      eq(invites.id, inviteId),
    )
    const [invite] = await tx
      .select({ orgId: invites.orgId, role: invites.role })
      .from(invites)
      .where(target)
      .for('update')
    if (!invite) throw new NotFoundError('Invite not found')
    if (permissions.cannot('revoke', inviteSchema.parse(invite))) {
      throw new ForbiddenError('You do not have permission to revoke invites')
    }
    await tx.delete(invites).where(target)
  })
}
