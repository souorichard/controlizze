import { createHash } from 'node:crypto'
import { and, eq, gt, sql } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { hashToken } from '../../utils/hash-token.ts'
import type { OAuthExchangeOptions } from './oauth-exchange-options.ts'

interface ConsumeOAuthAttemptOptions
  extends Pick<OAuthExchangeOptions, 'state' | 'codeVerifier'> {
  provider: (typeof schema.oauthAttempts.$inferSelect)['provider']
}

export async function consumeOAuthAttempt({
  provider,
  state,
  codeVerifier,
}: ConsumeOAuthAttemptOptions) {
  const codeChallenge = createHash('sha256')
    .update(codeVerifier, 'ascii')
    .digest('base64url')
  const [attempt] = await db
    .delete(schema.oauthAttempts)
    .where(
      and(
        eq(schema.oauthAttempts.stateHash, hashToken(state)),
        eq(schema.oauthAttempts.provider, provider),
        eq(schema.oauthAttempts.codeChallenge, codeChallenge),
        gt(schema.oauthAttempts.expiresAt, sql`statement_timestamp()`),
      ),
    )
    .returning({ provider: schema.oauthAttempts.provider })

  return Boolean(attempt)
}
