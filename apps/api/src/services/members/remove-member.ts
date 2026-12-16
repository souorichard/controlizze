import { memberSchema } from '@controlizze/rbac'
import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { ForbiddenError } from '../../http/errors/forbidden-error.ts'
import { NotFoundError } from '../../http/errors/not-found-error.ts'
import {
  getOrganizationActor,
  type OrganizationActorOptions,
} from '../orgs/get-organization-actor.ts'

interface RemoveMemberOptions extends OrganizationActorOptions {
  memberId: string
}

export async function removeMember({
  memberId,
  ...actor
}: RemoveMemberOptions) {
  const { members } = schema
  await db.transaction(async (tx) => {
    const { organization, permissions } = await getOrganizationActor(tx, actor)
    if (permissions.cannot('delete', 'Member')) {
      throw new ForbiddenError(
        'You do not have permission to remove members from this organization',
      )
    }
    const target = and(
      eq(members.id, memberId),
      eq(members.orgId, organization.id),
    )
    const [member] = await tx
      .select({
        orgId: members.orgId,
        userId: members.userId,
        role: members.role,
      })
      .from(members)
      .where(target)
      .for('update')
    if (!member) throw new NotFoundError('Member not found')
    if (permissions.cannot('delete', memberSchema.parse(member))) {
      throw new ForbiddenError(
        'You do not have permission to remove members from this organization',
      )
    }

    await tx.delete(members).where(target)
  })
}
