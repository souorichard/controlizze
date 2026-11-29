import { createHash, randomBytes } from 'node:crypto'
import { eq } from 'drizzle-orm'
import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { hashToken } from '../../../utils/hash-token.ts'
import { createTestApp } from '../../helpers/app.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import { makeUser } from '../../helpers/factories.ts'
import { createTestOAuthAttempt } from '../../helpers/oauth.ts'

const createPath = '/sessions/oauth/attempts'
const cancelPath = '/sessions/oauth/attempts/cancel'
const invalidAttempt = { message: 'Invalid or expired OAuth attempt' }
const fetchMock = vi.mocked(fetch)

describe('OAuth attempts', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
    fetchMock.mockClear()
  })

  afterEach(async () => {
    fetchMock.mockReset()
    await app.close()
  })

  it('stores a unique state digest, S256 challenge and 10-minute expiration', async () => {
    const issuedBefore = Date.now()
    const first = await createTestOAuthAttempt(app, 'GOOGLE')
    const second = await createTestOAuthAttempt(
      app,
      'GOOGLE',
      first.codeVerifier,
    )
    expect(second.state).not.toBe(first.state)

    const [attempt] = await db
      .select()
      .from(schema.oauthAttempts)
      .where(eq(schema.oauthAttempts.stateHash, hashToken(first.state)))

    expect(attempt).toEqual({
      stateHash: hashToken(first.state),
      provider: 'GOOGLE',
      codeChallenge: createHash('sha256')
        .update(first.codeVerifier)
        .digest('base64url'),
      expiresAt: expect.any(Date),
    })
    expect(attempt.expiresAt.getTime()).toBeGreaterThanOrEqual(
      issuedBefore + 599_000,
    )
    expect(attempt.expiresAt.getTime()).toBeLessThanOrEqual(
      Date.now() + 601_000,
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects invalid provider and challenge values before persisting', async () => {
    const response = await supertest(app.server)
      .post(createPath)
      .send({ provider: 'OTHER', codeChallenge: 'plain' })

    expect(response.status).toBe(400)
    expect(await db.select().from(schema.oauthAttempts)).toEqual([])
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    'google',
    'github',
  ])('rejects the old and malformed exchange contracts for %s', async (provider) => {
    const client = supertest(app.server)
    const code = 'oauth-code'
    const endpoint = `/sessions/${provider}`
    const legacy = await client.post(endpoint).send({ code })
    const malformed = await client
      .post(endpoint)
      .send({ code, state: 'invalid', codeVerifier: 'short' })

    expect(legacy.status).toBe(400)
    expect(malformed.status).toBe(400)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects a different provider or verifier without consuming the valid attempt', async () => {
    const proof = await createTestOAuthAttempt(app, 'GOOGLE')
    const client = supertest(app.server)
    const wrongProvider = await client
      .post('/sessions/github')
      .send({ ...proof, code: 'oauth-code' })
    const wrongVerifier = await client.post('/sessions/google').send({
      ...proof,
      code: 'oauth-code',
      codeVerifier: randomBytes(32).toString('base64url'),
    })

    expect(wrongProvider.status).toBe(400)
    expect(wrongVerifier.status).toBe(400)
    expect(wrongProvider.body).toEqual(invalidAttempt)
    expect(wrongVerifier.body).toEqual(invalidAttempt)
    expect(await db.select().from(schema.oauthAttempts)).toHaveLength(1)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects expired attempts and prunes them on registration', async () => {
    const proof = await createTestOAuthAttempt(app, 'GOOGLE')
    await db.update(schema.oauthAttempts).set({ expiresAt: new Date(0) })
    const response = await supertest(app.server)
      .post('/sessions/google')
      .send({ ...proof, code: 'oauth-code' })

    expect(response.status).toBe(400)
    expect(response.body).toEqual(invalidAttempt)
    expect(fetchMock).not.toHaveBeenCalled()
    const fresh = await createTestOAuthAttempt(app, 'GITHUB')
    expect(await db.select().from(schema.oauthAttempts)).toMatchObject([
      { stateHash: hashToken(fresh.state), provider: 'GITHUB' },
    ])
  })

  it('consumes matching cancellations idempotently and leaves unrelated attempts alone', async () => {
    const proof = await createTestOAuthAttempt(app, 'GOOGLE')
    const other = await createTestOAuthAttempt(app, 'GITHUB')
    const client = supertest(app.server)
    const wrongProvider = await client
      .post(cancelPath)
      .send({ provider: 'GITHUB', ...proof })
    expect(wrongProvider.status).toBe(204)
    expect(await db.select().from(schema.oauthAttempts)).toHaveLength(2)

    const cancellation = { provider: 'GOOGLE', ...proof }
    expect((await client.post(cancelPath).send(cancellation)).status).toBe(204)
    expect((await client.post(cancelPath).send(cancellation)).status).toBe(204)
    expect(await db.select().from(schema.oauthAttempts)).toMatchObject([
      { stateHash: hashToken(other.state), provider: 'GITHUB' },
    ])

    const response = await client
      .post('/sessions/google')
      .send({ ...proof, code: 'oauth-code' })
    expect(response.status).toBe(400)
    expect(response.body).toEqual(invalidAttempt)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    'GOOGLE',
    'GITHUB',
  ] as const)('uses the exact verifier and exchanges one concurrent callback for %s', async (provider) => {
    const proof = await createTestOAuthAttempt(app, provider)
    const user = await makeUser()
    const providerId = provider === 'GOOGLE' ? 'provider-user' : 123
    await db.insert(schema.authAccounts).values({
      provider,
      providerAccountId: String(providerId),
      userId: user.id,
    })
    fetchMock
      .mockResolvedValueOnce(
        Response.json({
          access_token: 'provider-token',
          token_type: 'bearer',
          scope: '',
        }),
      )
      .mockResolvedValueOnce(Response.json({ id: providerId }))

    const client = supertest(app.server)
    const exchange = () =>
      client
        .post(`/sessions/${provider.toLowerCase()}`)
        .send({ ...proof, code: 'oauth-code' })
    const results = await Promise.all([exchange(), exchange()])

    expect(results.map((result) => result.status).sort()).toEqual([200, 400])
    const successful = results.find((result) => result.status === 200)
    expect(app.jwt.verify(successful?.body.token)).toMatchObject({
      sub: user.id,
    })
    expect(results.find((result) => result.status === 400)?.body).toEqual(
      invalidAttempt,
    )
    expect(fetchMock).toHaveBeenCalledTimes(2)
    const [url, options] = fetchMock.mock.calls[0]
    expect(new URL(String(url)).search).toBe('')
    expect(options?.body).toBeInstanceOf(URLSearchParams)
    expect(
      new URLSearchParams(options?.body?.toString()).get('code_verifier'),
    ).toBe(proof.codeVerifier)
    expect(await db.select().from(schema.oauthAttempts)).toEqual([])

    const replay = await exchange()
    expect(replay.status).toBe(400)
    expect(replay.body).toEqual(invalidAttempt)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('never repeats a provider exchange after an ambiguous failure', async () => {
    const proof = await createTestOAuthAttempt(app, 'GOOGLE')
    const client = supertest(app.server)
    fetchMock.mockRejectedValueOnce(new Error('sensitive provider data'))

    const failed = await client
      .post('/sessions/google')
      .send({ ...proof, code: 'oauth-code' })
    const replay = await client
      .post('/sessions/google')
      .send({ ...proof, code: 'oauth-code' })

    expect(failed.status).toBe(500)
    expect(failed.body).toEqual({ message: 'Internal server error' })
    expect(replay.status).toBe(400)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('rate limits attempt creation and cancellation', async () => {
    const client = supertest(app.server)
    await createTestOAuthAttempt(app, 'GOOGLE')

    for (let count = 0; count < 29; count++) {
      const response = await client.post(cancelPath).send({
        provider: 'GOOGLE',
        state: 'A'.repeat(43),
        codeVerifier: 'B'.repeat(43),
      })
      expect(response.status).toBe(204)
    }

    const limited = await client
      .post(createPath)
      .send({ provider: 'GOOGLE', codeChallenge: 'C'.repeat(43) })
    expect(limited.status).toBe(429)
    const retryAfter = limited.headers['retry-after']
    expect(Number(retryAfter)).toBeGreaterThan(0)
    expect(limited.body).toEqual({
      message: `Too many requests, please try again in ${retryAfter} seconds`,
    })
    expect(await db.select().from(schema.oauthAttempts)).toHaveLength(1)
  })
})
