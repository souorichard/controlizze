import { and, eq, gt } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { BadRequestError } from '../../http/errors/bad-request-error.ts'
import {
  getPendingInviteForUser,
  type InviteRecipientOptions,
} from './get-pending-invite-for-user.ts'

export async function acceptInvite(options: InviteRecipientOptions) {
  const { invites, members, organizations } = schema
  const { inviteId, organizationId, email, codeHash } =
    await getPendingInviteForUser(options)

  await db.transaction(async (tx) => {
    const [organization] = await tx
      .select({ id: organizations.id })
      .from(organizations)
      .where(eq(organizations.id, organizationId))
      .for('update')
    if (!organization) throw new BadRequestError('Invalid or expired invite')

    const [acceptedInvite] = await tx
      .update(invites)
      .set({ status: 'accepted' })
      .where(
        and(
          eq(invites.id, inviteId),
          eq(invites.orgId, organization.id),
          eq(invites.tokenHash, codeHash),
          eq(invites.email, email),
          eq(invites.status, 'pending'),
          gt(invites.expiresAt, new Date()),
        ),
      )
      .returning({ role: invites.role, orgId: invites.orgId })

    if (!acceptedInvite) {
      throw new BadRequestError('Invalid or expired invite')
    }

    await tx.insert(members).values({
      role: acceptedInvite.role,
      userId: options.userId,
      orgId: acceptedInvite.orgId,
    })
  })
}
