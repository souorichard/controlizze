import { cleanExpiredOAuthAttemptsJob } from './clean-expired-oauth-attempts-job.ts'
import { cleanExpiredTokensJob } from './clean-expired-tokens-job.ts'
import type { createJob } from './create-job.ts'
import { expireInvitesJob } from './expire-invites-job.ts'
import { startRecurrencesJob } from './start-recurrences-job.ts'

export function registerJobs() {
  const jobs: ReturnType<typeof createJob>[] = []

  for (const register of [
    startRecurrencesJob,
    expireInvitesJob,
    cleanExpiredTokensJob,
    cleanExpiredOAuthAttemptsJob,
  ]) {
    try {
      jobs.push(register())
    } catch (error) {
      console.error(`[Jobs] Failed to register ${register.name}:`, error)
    }
  }

  return jobs
}
