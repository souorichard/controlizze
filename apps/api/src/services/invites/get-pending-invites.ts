import { and, desc, eq, gt } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { NotFoundError } from '../../http/errors/not-found-error.ts'
import { selectInvitesWithOrganization } from './select-invites-with-organization.ts'

interface GetPendingInvitesOptions {
  userId: string
}

export async function getPendingInvites({ userId }: GetPendingInvitesOptions) {
  const { invites, users } = schema
  const [user] = await db
    .select({ email: users.email })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)

  if (!user) {
    throw new NotFoundError('User not found')
  }

  return selectInvitesWithOrganization()
    .where(
      and(
        eq(invites.email, user.email),
        eq(invites.status, 'pending'),
        gt(invites.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(invites.createdAt))
}
