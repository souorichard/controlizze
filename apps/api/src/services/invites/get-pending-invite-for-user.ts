import { and, eq, gt } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { BadRequestError } from '../../http/errors/bad-request-error.ts'
import { NotFoundError } from '../../http/errors/not-found-error.ts'
import { hashToken } from '../../utils/hash-token.ts'

export interface InviteRecipientOptions {
  code: string
  userId: string
}

export async function getPendingInviteForUser({
  code,
  userId,
}: InviteRecipientOptions) {
  const { invites, users } = schema
  const codeHash = hashToken(code)
  const [invite] = await db
    .select({ id: invites.id, email: invites.email, orgId: invites.orgId })
    .from(invites)
    .where(
      and(
        eq(invites.tokenHash, codeHash),
        eq(invites.status, 'pending'),
        gt(invites.expiresAt, new Date()),
      ),
    )
    .limit(1)

  if (!invite) {
    throw new BadRequestError('Invalid or expired invite')
  }

  const [user] = await db
    .select({ email: users.email })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)

  if (!user) {
    throw new NotFoundError('User not found')
  }

  if (invite.email !== user.email) {
    throw new BadRequestError('This invite belongs to another user')
  }

  return {
    inviteId: invite.id,
    organizationId: invite.orgId,
    email: user.email,
    codeHash,
  }
}
