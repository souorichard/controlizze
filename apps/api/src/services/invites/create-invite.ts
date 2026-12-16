import { randomBytes } from 'node:crypto'
import { inviteSchema } from '@controlizze/rbac'
import dayjs from 'dayjs'
import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { ConflictError } from '../../http/errors/conflict-error.ts'
import { ForbiddenError } from '../../http/errors/forbidden-error.ts'
import { emails } from '../../lib/mail/index.ts'
import { hashToken } from '../../utils/hash-token.ts'
import {
  getOrganizationActor,
  type OrganizationActorOptions,
} from '../orgs/get-organization-actor.ts'

interface CreateInviteOptions
  extends OrganizationActorOptions,
    Pick<typeof schema.invites.$inferSelect, 'email' | 'role'> {}

export async function createInvite({
  email,
  role,
  ...actor
}: CreateInviteOptions) {
  const { invites, members, users } = schema
  const { inviteId, code, organizationName, authorName } = await db.transaction(
    async (tx) => {
      const { organization, organizationName, permissions } =
        await getOrganizationActor(tx, actor)
      const organizationId = organization.id
      const { userId } = actor
      if (
        permissions.cannot(
          'create',
          inviteSchema.parse({ orgId: organizationId, role }),
        )
      ) {
        throw new ForbiddenError('You do not have permission to create invites')
      }

      const [existingMember] = await tx
        .select()
        .from(members)
        .innerJoin(users, eq(members.userId, users.id))
        .where(and(eq(members.orgId, organizationId), eq(users.email, email)))
        .limit(1)

      if (existingMember) {
        throw new ConflictError(
          'The user is already a member of this organization',
        )
      }

      const code = randomBytes(32).toString('hex')
      const codeHash = hashToken(code)
      const expiresAt = dayjs(new Date()).add(7, 'days').toDate()
      const [invite] = await tx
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

      const [author] = await tx
        .select({ name: users.name })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1)
      return {
        inviteId: invite.id,
        code,
        organizationName,
        authorName: author?.name ?? null,
      }
    },
  )

  const emailAccepted = await emails.sendInviteEmail({
    to: email,
    code,
    orgName: organizationName,
    authorName,
    role,
  })
  return { inviteId, emailAccepted }
}
