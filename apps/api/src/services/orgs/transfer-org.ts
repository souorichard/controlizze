import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { BadRequestError } from '../../http/errors/bad-request-error.ts'

interface TransferOrgOptions {
  organizationId: string
  userId: string
  transferToUserId: string
}

export async function transferOrg({
  organizationId,
  userId,
  transferToUserId,
}: TransferOrgOptions) {
  const { members, organizations } = schema
  const recipient = and(
    eq(members.orgId, organizationId),
    eq(members.userId, transferToUserId),
  )
  const [membership] = await db
    .select({ id: members.id })
    .from(members)
    .where(recipient)
    .limit(1)

  if (!membership) {
    throw new BadRequestError(
      'The target user is not a member of this organization',
    )
  }

  await db.transaction(async (tx) => {
    await tx.update(members).set({ role: 'owner' }).where(recipient)

    await tx
      .update(members)
      .set({ role: 'admin' })
      .where(and(eq(members.orgId, organizationId), eq(members.userId, userId)))

    await tx
      .update(organizations)
      .set({ ownerId: transferToUserId })
      .where(eq(organizations.id, organizationId))
  })
}
