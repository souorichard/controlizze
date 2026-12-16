import { organizationSchema } from '@controlizze/rbac'
import { and, eq } from 'drizzle-orm'
import type { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { ForbiddenError } from '../../http/errors/forbidden-error.ts'
import { getUserPermissions } from '../../utils/get-user-permissions.ts'

export interface OrganizationActorOptions {
  slug: string
  userId: string
}

export async function getOrganizationActor(
  tx: Pick<typeof db, 'select'>,
  { slug, userId }: OrganizationActorOptions,
) {
  const { organizations, members, users } = schema
  // Serialize organization writes before resolving either membership.
  const [org] = await tx
    .select({
      id: organizations.id,
      ownerId: organizations.ownerId,
      name: organizations.name,
    })
    .from(organizations)
    .where(eq(organizations.slug, slug))
    .for('update')

  if (!org)
    throw new ForbiddenError('You are not a member of this organization')

  const [membership] = await tx
    .select({ role: members.role })
    .from(members)
    .innerJoin(users, eq(members.userId, users.id))
    .where(and(eq(members.orgId, org.id), eq(members.userId, userId)))
    .for('key share', { of: users })

  if (!membership)
    throw new ForbiddenError('You are not a member of this organization')

  const organization = organizationSchema.parse(org)
  const permissions = getUserPermissions(userId, membership.role, organization)
  return { organization, organizationName: org.name, permissions }
}
