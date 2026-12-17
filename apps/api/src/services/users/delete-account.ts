import { eq, sql } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { ConflictError } from '../../http/errors/conflict-error.ts'

export async function deleteAccount(userId: string) {
  const { organizations, users } = schema
  const message =
    'Transfer or delete your organizations before deleting your account'
  const [owned] = await db
    .select({ id: organizations.id })
    .from(organizations)
    .where(eq(organizations.ownerId, userId))
    .limit(1)
  if (owned) throw new ConflictError(message)

  const { categories, invites, members, recurrences, transactions } = schema
  const affectedOrganizations = sql`
    select ${members.orgId} as id from ${members} where ${members.userId} = ${userId}
    union select ${transactions.orgId} from ${transactions} where ${transactions.ownerId} = ${userId}
    union select ${recurrences.orgId} from ${recurrences} where ${recurrences.ownerId} = ${userId}
    union select ${categories.orgId} from ${categories} where ${categories.ownerId} = ${userId}
    union select ${invites.orgId} from ${invites} where ${invites.authorId} = ${userId}
  `

  try {
    for (;;) {
      const deleted = await db.transaction(async (tx) => {
        const locked = await tx
          .select({ id: organizations.id })
          .from(organizations)
          .where(sql`${organizations.id} in (${affectedOrganizations})`)
          .orderBy(organizations.id)
          .for('no key update')

        const [account] = await tx
          .select({ id: users.id })
          .from(users)
          .where(eq(users.id, userId))
          .for('update')
        if (!account) return true

        // Retry from the organization locks if a reference appeared before
        // locking the account. A foreign key cannot add one while it is locked.
        const lockedIds = new Set(locked.map(({ id }) => id))
        const { rows }: { rows: { id: string }[] } = await tx.execute(
          affectedOrganizations,
        )
        if (rows.some(({ id }) => !lockedIds.has(id))) return false

        await tx.delete(users).where(eq(users.id, userId))
        return true
      })
      if (deleted) return
    }
  } catch (error) {
    const cause = error instanceof Error ? error.cause : undefined
    if (
      typeof cause === 'object' &&
      cause !== null &&
      'code' in cause &&
      cause.code === '23503' &&
      'constraint' in cause &&
      cause.constraint === 'organizations_owner_id_users_id_fk'
    ) {
      throw new ConflictError(message)
    }
    throw error
  }
}
