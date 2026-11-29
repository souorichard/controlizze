import { index, pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import { accountProviderEnum } from './enums.ts'

export const oauthAttempts = pgTable(
  'oauth_attempts',
  {
    stateHash: text().primaryKey(),
    provider: accountProviderEnum().notNull(),
    codeChallenge: text().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
  },
  (table) => [index('oauth_attempts_expires_at_idx').on(table.expiresAt)],
)
