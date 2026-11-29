import { randomBytes } from 'node:crypto'
import { compare } from 'bcryptjs'
import { eq } from 'drizzle-orm'
import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { hashToken } from '../../../utils/hash-token.ts'
import { createTestApp } from '../../helpers/app.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import { makeUser } from '../../helpers/factories.ts'

const now = new Date('2026-07-01T15:00:00.000Z')
const future = new Date('2026-07-01T16:00:00.000Z')

describe.each([
  {
    endpoint: '/sessions/forgot-password/reset',
    type: 'PASSWORD_RECOVER',
    otherType: 'EMAIL_VERIFICATION',
  },
  {
    endpoint: '/sessions/verify-email',
    type: 'EMAIL_VERIFICATION',
    otherType: 'PASSWORD_RECOVER',
  },
] as const)('credential consumption at $endpoint', ({
  endpoint,
  type,
  otherType,
}) => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(now)
  })

  afterEach(async () => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    await app.close()
  })

  async function setupCredential(
    tokenType: typeof type | typeof otherType = type,
    expiresAt = future,
  ) {
    const user = await makeUser({ emailVerifiedAt: null })
    const code = randomBytes(32).toString('hex')
    const [token] = await db
      .insert(schema.tokens)
      .values({
        tokenHash: hashToken(code),
        type: tokenType,
        userId: user.id,
        expiresAt,
      })
      .returning()

    return { user, code, token }
  }

  function consume(code: string, password = 'newpassword123') {
    const request = supertest(app.server).post(endpoint).query({ code })
    return type === 'PASSWORD_RECOVER' ? request.send({ password }) : request
  }

  function readToken(id: string) {
    return db.select().from(schema.tokens).where(eq(schema.tokens.id, id))
  }

  async function readUser(id: string) {
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, id))
    return user
  }

  async function expectEffect(
    original: typeof schema.users.$inferSelect,
    password: string,
  ) {
    const updated = await readUser(original.id)

    if (type === 'PASSWORD_RECOVER') {
      expect(updated.passwordHash).not.toBeNull()
      expect(await compare(password, updated.passwordHash ?? '')).toBe(true)
      expect(updated.emailVerifiedAt).toBeNull()
      return
    }

    expect(updated.emailVerifiedAt).toEqual(now)
    expect(updated.passwordHash).toBe(original.passwordHash)
  }

  it('applies the effect only once when two requests try to consume the same token', async () => {
    const { user, code, token } = await setupCredential()
    const bothRequestsReady = Promise.withResolvers<void>()
    const transaction = db.transaction.bind(db)
    let requestsReady = 0
    vi.spyOn(db, 'transaction').mockImplementation(async (run, config) => {
      requestsReady += 1
      if (requestsReady === 2) bothRequestsReady.resolve()
      await bothRequestsReady.promise
      return transaction(run, config)
    })

    const passwords = ['first-password', 'second-password']
    const responses = await Promise.all(
      passwords.map((password) => consume(code, password)),
    )

    expect(responses.map(({ status }) => status).sort()).toEqual([204, 400])
    expect(responses.find(({ status }) => status === 400)?.body).toEqual({
      message: 'Invalid or expired token',
    })

    const winningRequest = responses.findIndex(({ status }) => status === 204)
    await expectEffect(user, passwords[winningRequest])
    if (type === 'PASSWORD_RECOVER') {
      const updated = await readUser(user.id)
      const losingPassword = passwords[1 - winningRequest]
      expect(await compare(losingPassword, updated.passwordHash ?? '')).toBe(
        false,
      )
    }
    expect(await readToken(token.id)).toEqual([])
  })

  it.each([
    'wrong type',
    'expiration boundary',
  ] as const)('preserves the token and account when eligibility fails at %s', async (reason) => {
    const { user, code, token } =
      reason === 'wrong type'
        ? await setupCredential(otherType)
        : await setupCredential(type, now)

    const response = await consume(code)

    expect(response.status).toBe(400)
    expect(response.body).toEqual({ message: 'Invalid or expired token' })
    expect(await readToken(token.id)).toEqual([token])
    expect(await readUser(user.id)).toEqual(user)
  })

  it('restores the token and the account if the transaction rolls back', async () => {
    const { user, code, token } = await setupCredential()
    const transaction = db.transaction.bind(db)
    vi.spyOn(console, 'log').mockImplementation(() => undefined)
    vi.spyOn(db, 'transaction').mockImplementationOnce((run, config) =>
      transaction(async (tx) => {
        await run(tx)
        throw new Error('Force credential consumption rollback')
      }, config),
    )

    const failure = await consume(code)

    expect(failure.status).toBe(500)
    expect(failure.body).toEqual({ message: 'Internal server error' })
    expect(await readToken(token.id)).toEqual([token])
    expect(await readUser(user.id)).toEqual(user)

    const retry = await consume(code)

    expect(retry.status).toBe(204)
    await expectEffect(user, 'newpassword123')
    expect(await readToken(token.id)).toEqual([])
  })
})
