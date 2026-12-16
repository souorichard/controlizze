import { and, count, desc, eq, inArray } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'

interface GetInvitesOptions {
  organizationId: string
  roles: (typeof schema.invites.$inferSelect)['role'][]
  page: number
  perPage: number
}

export async function getInvites({
  organizationId,
  roles,
  page,
  perPage,
}: GetInvitesOptions) {
  const { invites, users } = schema
  const target = and(
    eq(invites.orgId, organizationId),
    inArray(invites.role, roles),
  )
  const [{ total }] = await db
    .select({ total: count() })
    .from(invites)
    .where(target)

  const rows = await db
    .select({
      id: invites.id,
      email: invites.email,
      role: invites.role,
      status: invites.status,
      expiresAt: invites.expiresAt,
      author: {
        id: users.id,
        name: users.name,
        avatarUrl: users.avatarUrl,
      },
      createdAt: invites.createdAt,
    })
    .from(invites)
    .leftJoin(users, eq(invites.authorId, users.id))
    .where(target)
    .limit(perPage)
    .offset((page - 1) * perPage)
    .orderBy(desc(invites.createdAt))

  return { invites: rows, total }
}
