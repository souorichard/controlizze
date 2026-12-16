import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { BadRequestError } from '../../http/errors/bad-request-error.ts'
import { ForbiddenError } from '../../http/errors/forbidden-error.ts'
import {
  getOrganizationActor,
  type OrganizationActorOptions,
} from './get-organization-actor.ts'

interface TransferOrgOptions extends OrganizationActorOptions {
  transferToUserId: string
}

export async function transferOrg({
  transferToUserId,
  ...actor
}: TransferOrgOptions) {
  const { members, organizations, users } = schema
  await db.transaction(async (tx) => {
    const { organization, permissions } = await getOrganizationActor(tx, actor)
    if (permissions.cannot('transfer_ownership', organization)) {
      throw new ForbiddenError(
        'You do not have permission to transfer ownership of this organization',
      )
    }
    if (transferToUserId === organization.ownerId) return

    const recipient = and(
      eq(members.orgId, organization.id),
      eq(members.userId, transferToUserId),
    )
    const [membership] = await tx
      .select({ role: members.role })
      .from(members)
      .innerJoin(users, eq(members.userId, users.id))
      .where(recipient)
      .for('key share', { of: users })
    if (!membership) {
      throw new BadRequestError(
        'The target user is not a member of this organization',
      )
    }
    if (membership.role !== 'admin') {
      await tx.update(members).set({ role: 'admin' }).where(recipient)
    }
    await tx
      .update(organizations)
      .set({ ownerId: transferToUserId })
      .where(eq(organizations.id, organization.id))
  })
}
