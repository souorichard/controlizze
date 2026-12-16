import { asc, count, desc, eq, sql } from 'drizzle-orm'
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
  const { members, organizations, users } = schema
  const target = eq(members.orgId, organizationId)
  const isOwner = sql<boolean>`${members.userId} = ${organizations.ownerId}`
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
      isOwner,
      avatarUrl: users.avatarUrl,
      userId: users.id,
      createdAt: users.createdAt,
    })
    .from(members)
    .innerJoin(users, eq(members.userId, users.id))
    .innerJoin(organizations, eq(members.orgId, organizations.id))
    .where(target)
    .limit(perPage)
    .offset((page - 1) * perPage)
    .orderBy(desc(isOwner), asc(members.role), asc(members.id))

  return { members: rows, total }
}
