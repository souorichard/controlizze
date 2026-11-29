import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { env } from '../../env.ts'
import { assertTestDatabase } from './test-database.ts'

export async function cleanDatabase() {
  assertTestDatabase(env.NODE_ENV, env.DATABASE_URL)

  await db.delete(schema.invites)
  await db.delete(schema.tokens)
  await db.delete(schema.oauthAttempts)
  await db.delete(schema.transactions)
  await db.delete(schema.recurrences)
  await db.delete(schema.categories)
  await db.delete(schema.members)
  await db.delete(schema.organizations)
  await db.delete(schema.users)
}
