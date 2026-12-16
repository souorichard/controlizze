import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { NotFoundError } from '../../http/errors/not-found-error.ts'

interface UpdateMemberRoleOptions {
  organizationId: string
  memberId: string
  role: (typeof schema.members.$inferSelect)['role']
}

export async function updateMemberRole({
  organizationId,
  memberId,
  role,
}: UpdateMemberRoleOptions) {
  const { members } = schema
  const target = and(
    eq(members.id, memberId),
    eq(members.orgId, organizationId),
  )
  const [member] = await db
    .select({ id: members.id })
    .from(members)
    .where(target)
    .limit(1)

  if (!member) {
    throw new NotFoundError('Member not found')
  }

  await db.update(members).set({ role }).where(target)
}
