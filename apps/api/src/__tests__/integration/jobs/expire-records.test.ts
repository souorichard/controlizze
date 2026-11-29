import { sql } from 'drizzle-orm'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { cleanExpiredOAuthAttemptsJob } from '../../../jobs/clean-expired-oauth-attempts-job.ts'
import { cleanExpiredTokensJob } from '../../../jobs/clean-expired-tokens-job.ts'
import { expireInvitesJob } from '../../../jobs/expire-invites-job.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeInvite,
  makeOrganization,
  makeUser,
} from '../../helpers/factories.ts'

const now = new Date('2100-07-15T15:00:00.000Z')
const expired = new Date('2100-07-15T14:59:59.999Z')
const valid = new Date('2100-07-15T15:00:00.001Z')

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.spyOn(console, 'log').mockImplementation(() => undefined)
  await cleanDatabase()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('deletes expired verification and recovery tokens, including the exact cutoff', async () => {
  const user = await makeUser()
  await db.insert(schema.tokens).values([
    {
      tokenHash: 'expired-email-verification',
      type: 'EMAIL_VERIFICATION',
      userId: user.id,
      expiresAt: expired,
    },
    {
      tokenHash: 'expired-password-recovery',
      type: 'PASSWORD_RECOVER',
      userId: user.id,
      expiresAt: now,
    },
    {
      tokenHash: 'valid-password-recovery',
      type: 'PASSWORD_RECOVER',
      userId: user.id,
      expiresAt: valid,
    },
  ])

  await cleanExpiredTokensJob().stop()

  expect(await db.select().from(schema.tokens)).toMatchObject([
    { tokenHash: 'valid-password-recovery', expiresAt: valid },
  ])
})

it('deletes expired OAuth attempts using the database clock and retains valid attempts', async () => {
  await db.insert(schema.oauthAttempts).values([
    {
      stateHash: 'expired-attempt',
      provider: 'GOOGLE',
      codeChallenge: 'expired-challenge',
      expiresAt: sql`statement_timestamp() - interval '1 second'`,
    },
    {
      stateHash: 'valid-attempt',
      provider: 'GITHUB',
      codeChallenge: 'valid-challenge',
      expiresAt: sql`statement_timestamp() + interval '10 minutes'`,
    },
  ])

  await cleanExpiredOAuthAttemptsJob().stop()
  await cleanExpiredOAuthAttemptsJob().stop()

  expect(await db.select().from(schema.oauthAttempts)).toMatchObject([
    {
      stateHash: 'valid-attempt',
      provider: 'GITHUB',
      codeChallenge: 'valid-challenge',
    },
  ])
})

it('expires only overdue pending invites', async () => {
  const user = await makeUser()
  const org = await makeOrganization(user.id)
  const fixtures = [
    ['pending-expired@example.com', expired, 'PENDING', 'EXPIRED'],
    ['pending-at-cutoff@example.com', now, 'PENDING', 'PENDING'],
    ['pending-valid@example.com', valid, 'PENDING', 'PENDING'],
    ['already-accepted@example.com', expired, 'ACCEPTED', 'ACCEPTED'],
  ] as const
  for (const [email, expiresAt, status] of fixtures) {
    await makeInvite(org.id, user.id, email, { expiresAt, status })
  }

  await expireInvitesJob().stop()

  const invites = await db
    .select({ email: schema.invites.email, status: schema.invites.status })
    .from(schema.invites)
  expect(invites).toHaveLength(fixtures.length)
  expect(invites).toEqual(
    expect.arrayContaining(
      fixtures.map(([email, , , status]) => ({ email, status })),
    ),
  )
})
