import { and, eq } from 'drizzle-orm'
import type { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { ForbiddenError } from '../../http/errors/forbidden-error.ts'

interface LockFinancialOrganizationOptions {
  organizationId: string
  userId: string
}

export async function lockFinancialOrganization(
  tx: Pick<typeof db, 'select'>,
  { organizationId, userId }: LockFinancialOrganizationOptions,
) {
  const { organizations, members } = schema
  await tx
    .select({ id: organizations.id })
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .for('no key update')

  const [membership] = await tx
    .select({ role: members.role })
    .from(members)
    .where(and(eq(members.orgId, organizationId), eq(members.userId, userId)))

  if (!membership) {
    throw new ForbiddenError('You are not a member of this organization')
  }

  return membership
}
