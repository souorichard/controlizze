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

interface UpdateMemberRoleOptions extends OrganizationActorOptions {
  memberId: string
  role: (typeof schema.members.$inferSelect)['role']
}

export async function updateMemberRole({
  memberId,
  role,
  ...actor
}: UpdateMemberRoleOptions) {
  const { members } = schema
  await db.transaction(async (tx) => {
    const { organization, permissions } = await getOrganizationActor(tx, actor)
    if (permissions.cannot('update', 'Member')) {
      throw new ForbiddenError(
        'You do not have permission to update this member',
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

    const current = memberSchema.parse(member)
    if (
      permissions.cannot('update', current) ||
      permissions.cannot('update', { ...current, role })
    ) {
      throw new ForbiddenError(
        'You do not have permission to update this member',
      )
    }

    await tx.update(members).set({ role }).where(target)
  })
}
