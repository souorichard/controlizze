import { eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { ForbiddenError } from '../../http/errors/forbidden-error.ts'
import {
  getOrganizationActor,
  type OrganizationActorOptions,
} from './get-organization-actor.ts'

export async function shutdownOrg(actor: OrganizationActorOptions) {
  await db.transaction(async (tx) => {
    const { organization, permissions } = await getOrganizationActor(tx, actor)
    if (permissions.cannot('delete', organization)) {
      throw new ForbiddenError(
        'You do not have permission to deactivate this organization',
      )
    }

    await tx
      .delete(schema.organizations)
      .where(eq(schema.organizations.id, organization.id))
  })
}
