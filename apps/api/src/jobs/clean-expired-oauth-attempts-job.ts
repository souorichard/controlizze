import { lte, sql } from 'drizzle-orm'
import { db } from '../db/index.ts'
import { oauthAttempts } from '../db/schema/oauth-attempts.ts'
import { createJob } from './create-job.ts'

export function cleanExpiredOAuthAttemptsJob() {
  return createJob({
    name: 'CleanExpiredOAuthAttemptsJob',
    fn: async () => {
      await db
        .delete(oauthAttempts)
        .where(lte(oauthAttempts.expiresAt, sql`statement_timestamp()`))
    },
    schedule: {
      production: '*/10 * * * *',
      development: '*/10 * * * *',
    },
  })
}
