import { randomBytes } from 'node:crypto'
import { and, eq, sql } from 'drizzle-orm'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { emails } from '../../../lib/mail/index.ts'
import { hashToken } from '../../../utils/hash-token.ts'
import { createTestApp } from '../../helpers/app.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import { makeUser } from '../../helpers/factories.ts'

const { users, tokens } = schema
type TokenType = (typeof tokens.$inferSelect)['type']

let app: Awaited<ReturnType<typeof createTestApp>>

beforeEach(async () => {
  vi.clearAllMocks()
  app = await createTestApp()
  await cleanDatabase()
})

afterEach(async () => {
  vi.restoreAllMocks()
  await app.close()
})

async function storeToken(userId: string, type: TokenType) {
  const code = randomBytes(32).toString('hex')
  const [token] = await db
    .insert(tokens)
    .values({
      userId,
      type,
      tokenHash: hashToken(code),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    })
    .returning()

  return { code, token }
}

function readTokens(userId: string, type: TokenType) {
  return db
    .select()
    .from(tokens)
    .where(and(eq(tokens.userId, userId), eq(tokens.type, type)))
}

async function expectAccountLockWaiters(count: number) {
  await expect
    .poll(
      async () => {
        const {
          rows: [activity],
        } = await db.execute<{ waiting: number }>(sql`
          select count(*)::int as waiting
          from pg_stat_activity
          where datname = current_database()
            and wait_event_type = 'Lock'
            and query like '%from "users"%for update%'
        `)
        return activity.waiting
      },
      { timeout: 3_000 },
    )
    .toBe(count)
}

describe.each([
  {
    type: 'email_verification',
    otherType: 'password_recover',
    endpoint: '/sessions/resend-verification',
    consumptionEndpoint: '/sessions/verify-email',
    sendEmail: emails.sendVerifyEmailEmail,
  },
  {
    type: 'password_recover',
    otherType: 'email_verification',
    endpoint: '/sessions/forgot-password',
    consumptionEndpoint: '/sessions/forgot-password/reset',
    sendEmail: emails.sendRecoverPasswordEmail,
  },
] as const)('account token replacement for $type', ({
  type,
  otherType,
  endpoint,
  consumptionEndpoint,
  sendEmail,
}) => {
  function issue(email: string) {
    return app.inject({ method: 'POST', url: endpoint, payload: { email } })
  }

  function consume(code: string) {
    return app.inject({
      method: 'POST',
      url: consumptionEndpoint,
      query: { code },
      payload:
        type === 'password_recover' ? { password: 'new-password' } : undefined,
    })
  }

  it('serializes simultaneous requests and replaces all earlier tokens for the same purpose', async () => {
    const user = await makeUser({ emailVerifiedAt: null })
    const otherUser = await makeUser({ email: 'other@example.com' })
    const previous = [
      await storeToken(user.id, type),
      await storeToken(user.id, type),
    ]
    const otherPurpose = await storeToken(user.id, otherType)
    const otherAccount = await storeToken(otherUser.id, type)
    const requests: ReturnType<typeof issue>[] = []
    const startedAt = Date.now()

    try {
      await db.transaction(async (tx) => {
        await tx
          .select({ id: users.id })
          .from(users)
          .where(eq(users.id, user.id))
          .for('update')
        requests.push(issue(user.email), issue(user.email))
        await expectAccountLockWaiters(2)
      })
    } finally {
      await Promise.allSettled(requests)
    }

    for (const response of await Promise.all(requests)) {
      expect(response.statusCode).toBe(201)
      expect(response.body).toBe('')
    }

    const deliveries = vi.mocked(sendEmail).mock.calls
    expect(deliveries).toHaveLength(2)
    const remaining = await readTokens(user.id, type)
    expect(remaining).toHaveLength(1)
    const [current] = remaining
    const sentCodes = deliveries.map(([message]) => message.code)
    expect(new Set(sentCodes).size).toBe(2)
    expect(sentCodes.map(hashToken)).toContain(current.tokenHash)
    expect(current.expiresAt.getTime() - startedAt).toBeGreaterThanOrEqual(
      3_600_000,
    )
    expect(await readTokens(user.id, otherType)).toEqual([otherPurpose.token])
    expect(await readTokens(otherUser.id, type)).toEqual([otherAccount.token])

    for (const code of [...previous.map((entry) => entry.code), ...sentCodes]) {
      if (hashToken(code) === current.tokenHash) continue
      const response = await consume(code)
      expect(response.statusCode).toBe(400)
      expect(response.json()).toEqual({ message: 'Invalid or expired token' })
    }
  })

  it('allows a newer request to finish while delivery of the older email is pending', async () => {
    const user = await makeUser({ emailVerifiedAt: null })
    const mailStarted = Promise.withResolvers<string>()
    const finishDelivery = Promise.withResolvers<boolean>()
    const mail = vi.mocked(sendEmail)
    mail.mockImplementationOnce(({ code }) => {
      mailStarted.resolve(code)
      return finishDelivery.promise
    })

    const first = issue(user.email)
    let second: ReturnType<typeof issue> | undefined
    try {
      const earlierCode = await Promise.race([
        mailStarted.promise,
        first.then(() => {
          throw new Error('The first delivery did not start')
        }),
      ])
      expect(await readTokens(user.id, type)).toEqual([
        expect.objectContaining({ tokenHash: hashToken(earlierCode) }),
      ])

      second = issue(user.email)
      await vi.waitFor(() => expect(mail).toHaveBeenCalledTimes(2), {
        timeout: 3_000,
      })
      expect((await second).statusCode).toBe(201)
      const [{ code: latestCode }] = mail.mock.calls[1]
      expect(await readTokens(user.id, type)).toEqual([
        expect.objectContaining({ tokenHash: hashToken(latestCode) }),
      ])
      expect((await consume(earlierCode)).statusCode).toBe(400)
      expect((await consume(latestCode)).statusCode).toBe(204)
    } finally {
      finishDelivery.resolve(true)
      await Promise.allSettled([first, second])
    }
    expect((await first).statusCode).toBe(201)
  })

  it('keeps the replacement committed when delivery fails', async () => {
    const user = await makeUser({ emailVerifiedAt: null })
    const previous = await storeToken(user.id, type)
    const mail = vi.mocked(sendEmail)
    mail.mockResolvedValueOnce(false)

    const response = await issue(user.email)
    expect(response.statusCode).toBe(201)
    expect(response.body).toBe('')
    expect(mail).toHaveBeenCalledOnce()
    const [{ code }] = mail.mock.calls[0]
    expect(await readTokens(user.id, type)).toEqual([
      expect.objectContaining({ tokenHash: hashToken(code) }),
    ])
    expect((await consume(previous.code)).statusCode).toBe(400)
  })

  it('preserves previous tokens and skips email when replacement rolls back', async () => {
    const user = await makeUser({ emailVerifiedAt: null })
    const previous = await storeToken(user.id, type)
    const transaction = db.transaction.bind(db)
    vi.spyOn(console, 'log').mockImplementation(() => undefined)
    vi.spyOn(db, 'transaction').mockImplementationOnce((run, config) =>
      transaction(async (tx) => {
        await run(tx)
        throw new Error('Force token replacement rollback')
      }, config),
    )

    const response = await issue(user.email)
    expect(response.statusCode).toBe(500)
    expect(response.json()).toEqual({ message: 'Internal server error' })
    expect(sendEmail).not.toHaveBeenCalled()
    expect(await readTokens(user.id, type)).toEqual([previous.token])
  })
})

it('rechecks email verification after waiting for a concurrent verification to commit', async () => {
  const user = await makeUser({ emailVerifiedAt: null })
  const existing = await storeToken(user.id, 'email_verification')
  const verificationWritten = Promise.withResolvers<void>()
  const commitVerification = Promise.withResolvers<void>()
  const transaction = db.transaction.bind(db)
  vi.spyOn(db, 'transaction').mockImplementationOnce((run, config) =>
    transaction(async (tx) => {
      const result = await run(tx)
      verificationWritten.resolve()
      await commitVerification.promise
      return result
    }, config),
  )

  const verification = app.inject({
    method: 'POST',
    url: '/sessions/verify-email',
    query: { code: existing.code },
  })
  const resend = Promise.race([
    verificationWritten.promise,
    verification.then(() => {
      throw new Error('Verification finished before taking the lock')
    }),
  ]).then(() => ({
    response: app.inject({
      method: 'POST',
      url: '/sessions/resend-verification',
      payload: { email: user.email },
    }),
  }))

  try {
    await resend
    await expectAccountLockWaiters(1)
  } finally {
    commitVerification.resolve()
    expect((await verification).statusCode).toBe(204)
    expect((await (await resend).response).statusCode).toBe(201)
  }

  expect(await readTokens(user.id, 'email_verification')).toEqual([])
  expect(emails.sendVerifyEmailEmail).not.toHaveBeenCalled()
})
