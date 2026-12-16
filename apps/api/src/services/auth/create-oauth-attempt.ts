import { randomBytes } from 'node:crypto'
import { lte, sql } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { hashToken } from '../../utils/hash-token.ts'

type CreateOAuthAttemptOptions = Pick<
  typeof schema.oauthAttempts.$inferSelect,
  'provider' | 'codeChallenge'
>

export async function createOAuthAttempt({
  provider,
  codeChallenge,
}: CreateOAuthAttemptOptions) {
  const state = randomBytes(32).toString('base64url')

  await db
    .delete(schema.oauthAttempts)
    .where(lte(schema.oauthAttempts.expiresAt, sql`statement_timestamp()`))
  await db.insert(schema.oauthAttempts).values({
    stateHash: hashToken(state),
    provider,
    codeChallenge,
    expiresAt: sql`statement_timestamp() + interval '10 minutes'`,
  })

  return state
}
