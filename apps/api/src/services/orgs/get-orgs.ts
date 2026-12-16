import { asc, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'

interface GetOrgsOptions {
  userId: string
}

export async function getOrgs({ userId }: GetOrgsOptions) {
  const { organizations, members } = schema
  return db
    .select({
      id: organizations.id,
      name: organizations.name,
      slug: organizations.slug,
      avatarUrl: organizations.avatarUrl,
      role: members.role,
    })
    .from(organizations)
    .innerJoin(members, eq(organizations.id, members.orgId))
    .where(eq(members.userId, userId))
    .orderBy(asc(organizations.createdAt))
}
