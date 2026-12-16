import { asc, count, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'

interface GetMembersOptions {
  organizationId: string
  page: number
  perPage: number
}

export async function getMembers({
  organizationId,
  page,
  perPage,
}: GetMembersOptions) {
  const { members, users } = schema
  const target = eq(members.orgId, organizationId)
  const [{ total }] = await db
    .select({ total: count() })
    .from(members)
    .where(target)

  const rows = await db
    .select({
      id: members.id,
      name: users.name,
      email: users.email,
      role: members.role,
      avatarUrl: users.avatarUrl,
      userId: users.id,
      createdAt: users.createdAt,
    })
    .from(members)
    .innerJoin(users, eq(members.userId, users.id))
    .where(target)
    .limit(perPage)
    .offset((page - 1) * perPage)
    .orderBy(asc(members.role))

  return { members: rows, total }
}
