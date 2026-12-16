import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { ForbiddenError } from '../../http/errors/forbidden-error.ts'
import {
  getOrganizationActor,
  type OrganizationActorOptions,
} from './get-organization-actor.ts'

export async function leaveOrg(actor: OrganizationActorOptions) {
  await db.transaction(async (tx) => {
    const { organization, permissions } = await getOrganizationActor(tx, actor)
    if (permissions.cannot('leave', organization)) {
      throw new ForbiddenError(
        'You do not have permission to leave this organization',
      )
    }

    const { members } = schema
    await tx
      .delete(members)
      .where(
        and(
          eq(members.orgId, organization.id),
          eq(members.userId, actor.userId),
        ),
      )
  })
}
