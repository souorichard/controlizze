import { eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'

export function selectInvitesWithOrganization() {
  const { invites, organizations, users } = schema
  return db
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
      org: { name: organizations.name },
      createdAt: invites.createdAt,
    })
    .from(invites)
    .leftJoin(users, eq(invites.authorId, users.id))
    .innerJoin(organizations, eq(invites.orgId, organizations.id))
}
