import { and, eq, lt } from 'drizzle-orm'
import { db } from '../db/index.ts'
import { invites } from '../db/schema/invites.ts'
import { createJob } from './create-job.ts'

export function expireInvitesJob() {
  return createJob({
    name: 'ExpireInvitesJob',
    fn: async () => {
      await db
        .update(invites)
        .set({ status: 'expired' })
        .where(
          and(eq(invites.status, 'pending'), lt(invites.expiresAt, new Date())),
        )
    },
    schedule: {
      production: '0 0 * * *',
      development: '*/5 * * * *',
    },
  })
}
