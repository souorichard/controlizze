import { eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { ForbiddenError } from '../../http/errors/forbidden-error.ts'
import {
  getOrganizationActor,
  type OrganizationActorOptions,
} from './get-organization-actor.ts'

interface UpdateOrgProfileOptions extends OrganizationActorOptions {
  changes: Partial<
    Pick<typeof schema.organizations.$inferInsert, 'name' | 'avatarUrl'>
  >
}

export async function updateOrgProfile({
  changes,
  ...actor
}: UpdateOrgProfileOptions) {
  await db.transaction(async (tx) => {
    const { organization, permissions } = await getOrganizationActor(tx, actor)
    if (permissions.cannot('update', organization)) {
      throw new ForbiddenError(
        'You do not have permission to update this organization',
      )
    }

    await tx
      .update(schema.organizations)
      .set(changes)
      .where(eq(schema.organizations.id, organization.id))
  })
}
