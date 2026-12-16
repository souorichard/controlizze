import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { createAvatar } from '../../utils/create-avatar.ts'
import { generateSlugWithSuffix } from '../../utils/create-slug.ts'

type OrganizationRecord = typeof schema.organizations.$inferSelect

interface CreateOrgOptions extends Pick<OrganizationRecord, 'name'> {
  userId: string
  description?: NonNullable<OrganizationRecord['description']>
}

export async function createOrg({
  userId,
  name,
  description,
}: CreateOrgOptions) {
  return db.transaction(async (tx) => {
    const [organization] = await tx
      .insert(schema.organizations)
      .values({
        name,
        slug: generateSlugWithSuffix(name),
        description,
        avatarUrl: createAvatar(name, 'glass'),
        ownerId: userId,
      })
      .returning()

    await tx.insert(schema.members).values({
      userId,
      orgId: organization.id,
      role: 'owner',
    })

    return organization
  })
}
