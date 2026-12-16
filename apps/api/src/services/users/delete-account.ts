import { eq } from 'drizzle-orm'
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

  try {
    await db.delete(users).where(eq(users.id, userId))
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
