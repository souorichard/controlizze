import { randomBytes } from 'node:crypto'
import dayjs from 'dayjs'
import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { ConflictError } from '../../http/errors/conflict-error.ts'
import { emails } from '../../lib/mail/index.ts'
import { hashToken } from '../../utils/hash-token.ts'

interface CreateInviteOptions
  extends Pick<typeof schema.invites.$inferSelect, 'email' | 'role'> {
  organizationId: string
  organizationName: string
  userId: string
}

export async function createInvite({
  organizationId,
  organizationName,
  userId,
  email,
  role,
}: CreateInviteOptions) {
  const { invites, members, users } = schema
  const [existingMember] = await db
    .select()
    .from(members)
    .innerJoin(users, eq(members.userId, users.id))
    .where(and(eq(members.orgId, organizationId), eq(users.email, email)))
    .limit(1)

  if (existingMember) {
    throw new ConflictError('The user is already a member of this organization')
  }

  const code = randomBytes(32).toString('hex')
  const codeHash = hashToken(code)
  const expiresAt = dayjs(new Date()).add(7, 'days').toDate()
  const [invite] = await db
    .insert(invites)
    .values({
      tokenHash: codeHash,
      email,
      role,
      expiresAt,
      authorId: userId,
      orgId: organizationId,
    })
    .onConflictDoNothing({ target: [invites.email, invites.orgId] })
    .returning({ id: invites.id })

  if (!invite) {
    throw new ConflictError('An invite already exists for this email')
  }

  const [author] = await db
    .select({ name: users.name })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)
  const emailAccepted = await emails.sendInviteEmail({
    to: email,
    code,
    orgName: organizationName,
    authorName: author?.name ?? null,
    role,
  })

  return { inviteId: invite.id, emailAccepted }
}
