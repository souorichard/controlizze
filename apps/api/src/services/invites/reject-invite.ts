import { and, eq, gt, sql } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { BadRequestError } from '../../http/errors/bad-request-error.ts'
import {
  getPendingInviteForUser,
  type InviteRecipientOptions,
} from './get-pending-invite-for-user.ts'

export async function rejectInvite(options: InviteRecipientOptions) {
  const { invites } = schema
  const { inviteId, organizationId, email, codeHash } =
    await getPendingInviteForUser(options)
  const target = and(
    eq(invites.id, inviteId),
    eq(invites.orgId, organizationId),
  )

  await db.transaction(async (tx) => {
    await tx
      .select({ id: invites.id })
      .from(invites)
      .where(target)
      .for('update')

    const [rejectedInvite] = await tx
      .update(invites)
      .set({ status: 'rejected' })
      .where(
        and(
          target,
          eq(invites.tokenHash, codeHash),
          eq(invites.email, email),
          eq(invites.status, 'pending'),
          gt(invites.expiresAt, sql`clock_timestamp()`),
        ),
      )
      .returning({ id: invites.id })

    if (!rejectedInvite) throw new BadRequestError('Invalid or expired invite')
  })
}
