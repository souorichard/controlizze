import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { createTestApp } from '../../helpers/app.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import { makeUser } from '../../helpers/factories.ts'
import { createTestOAuthAttempt } from '../../helpers/oauth.ts'

const tokenUrl = 'https://oauth2.googleapis.com/token'
const profileUrl = 'https://www.googleapis.com/oauth2/v2/userinfo'
const provider = 'google'

function identity(id = 'google-user-1', email?: string) {
  const profile: Record<string, unknown> = {
    id,
    name: 'OAuth User',
    email: email ?? 'first@example.com',
    verified_email: true,
  }
  return { profile }
}

const fetchMock = vi.mocked(fetch)

describe('POST /sessions/google', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
    fetchMock.mockClear()
    mockIdentities({ first: identity() })
  })

  afterEach(async () => {
    fetchMock.mockReset()
    await app.close()
  })

  async function signIn(code = 'first') {
    const proof = await createTestOAuthAttempt(app, provider)
    return supertest(app.server)
      .post('/sessions/google')
      .send({ code, ...proof })
  }

  function mockIdentities(
    identities: Record<string, ReturnType<typeof identity>>,
  ) {
    fetchMock.mockImplementation(async (input, options) => {
      const url = new URL(String(input))

      if (
        url.href === tokenUrl &&
        options?.method === 'POST' &&
        options.body instanceof URLSearchParams
      ) {
        const code = options.body.get('code')

        if (code && Object.hasOwn(identities, code)) {
          return Response.json({
            access_token: code,
            token_type: 'Bearer',
          })
        }
      }

      const authorization = new Headers(options?.headers).get('Authorization')
      const code = authorization?.startsWith('Bearer ')
        ? authorization.slice(7)
        : ''

      if (Object.hasOwn(identities, code)) {
        const account = identities[code]

        if (url.href === profileUrl) return Response.json(account.profile)
      }

      throw new Error('Unexpected outbound request in OAuth test')
    })
  }

  it('should create a locally unverified user and commit the OAuth account before issuing a JWT', async () => {
    const response = await signIn()

    expect(response.status).toBe(200)
    const users = await db.select().from(schema.users)
    const accounts = await db.select().from(schema.authAccounts)

    expect(users).toMatchObject([
      {
        name: 'OAuth User',
        email: 'first@example.com',
        emailVerifiedAt: null,
        passwordHash: null,
      },
    ])
    expect(accounts).toMatchObject([
      { provider, providerAccountId: 'google-user-1', userId: users[0].id },
    ])
    expect(app.jwt.verify(response.body.token)).toMatchObject({
      sub: users[0].id,
    })

    const [input, init] = fetchMock.mock.calls[0]
    expect(String(input)).toBe(tokenUrl)
    expect(init).toMatchObject({
      method: 'POST',
      redirect: 'error',
      signal: expect.any(AbortSignal),
    })
    expect(init?.body).toBeInstanceOf(URLSearchParams)
    expect(init?.body?.toString()).toContain('code=first')
    expect(init?.body?.toString()).toContain('client_secret=')
    expect(init?.body?.toString()).toContain('redirect_uri=')
    expect(
      fetchMock.mock.calls.every(
        ([, options]) => options?.signal instanceof AbortSignal,
      ),
    ).toBe(true)
  })

  it('should authenticate by provider account ID after the provider email changes or is omitted', async () => {
    const first = await signIn()
    expect(first.status).toBe(200)
    const [user] = await db.select().from(schema.users)
    const [account] = await db.select().from(schema.authAccounts)
    const otherUser = await makeUser({ email: 'changed@example.com' })
    mockIdentities({
      changed: identity('google-user-1', 'changed@example.com'),
      omitted: {
        profile: {
          ...identity().profile,
          email: undefined,
          verified_email: undefined,
        },
      },
    })

    const changed = await signIn('changed')
    expect(changed.status).toBe(200)
    expect(app.jwt.verify(changed.body.token)).toMatchObject({ sub: user.id })

    const omitted = await signIn('omitted')
    expect(omitted.status).toBe(200)
    expect(app.jwt.verify(omitted.body.token)).toMatchObject({ sub: user.id })
    expect(await db.select().from(schema.users)).toEqual(
      expect.arrayContaining([user, otherUser]),
    )
    expect(await db.select().from(schema.users)).toHaveLength(2)
    expect(await db.select().from(schema.authAccounts)).toEqual([account])
  })

  it.each([
    false,
    true,
  ])('should reject a new identity with an existing email (existing provider link: %s)', async (hasLink) => {
    const user = await makeUser({ email: 'first@example.com' })
    if (hasLink) {
      await db.insert(schema.authAccounts).values({
        provider,
        providerAccountId: 'another-google-user',
        userId: user.id,
      })
    }
    const accounts = await db.select().from(schema.authAccounts)

    const response = await signIn()

    expect(response.status).toBe(409)
    expect(response.body).toEqual({
      message: 'A user with this email already exists',
    })
    expect(await db.select().from(schema.users)).toEqual([user])
    expect(await db.select().from(schema.authAccounts)).toEqual(accounts)
  })

  it.each([
    { description: 'email is missing', email: undefined, verified: undefined },
    {
      description: 'email format is invalid',
      email: 'invalid-email',
      verified: true,
    },
    {
      description: 'email is unverified',
      email: 'first@example.com',
      verified: false,
    },
  ])('should reject a new account when $description', async ({
    email,
    verified,
  }) => {
    mockIdentities({
      first: {
        profile: { ...identity().profile, email, verified_email: verified },
      },
    })

    const response = await signIn()

    expect(response.status).toBe(400)
    expect(response.body).toEqual({ message: 'A verified email is required' })
    expect(await db.select().from(schema.users)).toEqual([])
    expect(await db.select().from(schema.authAccounts)).toEqual([])
  })

  it('should reject a code declined by the provider without saving local records', async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json(
        {
          error: 'invalid_grant',
          error_description: 'private provider data',
        },
        { status: 400 },
      ),
    )

    const response = await signIn()

    expect(response.status).toBe(400)
    expect(response.body).toEqual({ message: 'Invalid or expired OAuth code' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(await db.select().from(schema.users)).toEqual([])
    expect(await db.select().from(schema.authAccounts)).toEqual([])
  })

  it.each([
    {
      description: 'provider returns HTTP 503',
      response: () =>
        Response.json(
          { access_token: 'private provider data', token_type: 'Bearer' },
          { status: 503 },
        ),
    },
    {
      description: 'token JSON is invalid',
      response: () => new Response('private provider data'),
    },
    {
      description: 'token data is invalid',
      response: () => Response.json({ access_token: '', token_type: 'Bearer' }),
    },
  ])('should return a generic failure when $description', async ({
    response,
  }) => {
    fetchMock.mockResolvedValueOnce(response())

    const result = await signIn()

    expect(result.status).toBe(500)
    expect(result.body).toEqual({ message: 'Internal server error' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(await db.select().from(schema.users)).toEqual([])
    expect(await db.select().from(schema.authAccounts)).toEqual([])
  })

  it('should return a generic failure when the provider request times out', async () => {
    fetchMock.mockRejectedValueOnce(
      new DOMException('private provider data', 'TimeoutError'),
    )

    const response = await signIn()

    expect(response.status).toBe(500)
    expect(response.body).toEqual({ message: 'Internal server error' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(await db.select().from(schema.users)).toEqual([])
    expect(await db.select().from(schema.authAccounts)).toEqual([])
  })

  it('should reject a malformed provider identity', async () => {
    const account = identity()
    mockIdentities({
      first: { ...account, profile: { ...account.profile, id: null } },
    })

    const response = await signIn()

    expect(response.status).toBe(500)
    expect(response.body).toEqual({ message: 'Internal server error' })
    expect(await db.select().from(schema.users)).toEqual([])
    expect(await db.select().from(schema.authAccounts)).toEqual([])
  })

  it('should roll back the user if inserting the OAuth account fails', async () => {
    const transaction = db.transaction.bind(db)
    let linkInsertAttempted = false
    const transactionSpy = vi
      .spyOn(db, 'transaction')
      .mockImplementation((callback, config) =>
        transaction(async (tx) => {
          const insert = tx.insert.bind(tx)
          vi.spyOn(tx, 'insert').mockImplementation((table) => {
            if (table === schema.authAccounts) {
              linkInsertAttempted = true
              throw new Error('Simulated OAuth account write failure')
            }

            return insert(table)
          })
          return callback(tx)
        }, config),
      )

    try {
      const response = await signIn()

      expect(response.status).toBe(500)
      expect(response.body).toEqual({ message: 'Internal server error' })
      expect(linkInsertAttempted).toBe(true)
      expect(await db.select().from(schema.users)).toEqual([])
      expect(await db.select().from(schema.authAccounts)).toEqual([])
    } finally {
      transactionSpy.mockRestore()
    }
  })

  it.each([
    'first@example.com',
    'later@example.com',
  ])('should converge concurrent logins for the same identity with second email %s', async (secondEmail) => {
    mockIdentities({
      first: identity(),
      second: identity('google-user-1', secondEmail),
    })

    const responses = await Promise.all([signIn(), signIn('second')])

    expect(responses.map((response) => response.status)).toEqual([200, 200])
    const users = await db.select().from(schema.users)
    const accounts = await db.select().from(schema.authAccounts)
    expect(users).toHaveLength(1)
    expect(accounts).toMatchObject([
      { provider, providerAccountId: 'google-user-1', userId: users[0].id },
    ])

    for (const response of responses) {
      expect(app.jwt.verify(response.body.token)).toMatchObject({
        sub: users[0].id,
      })
    }
  })

  it('should allow only one identity to register a given email concurrently', async () => {
    mockIdentities({ first: identity(), second: identity('google-user-2') })

    const responses = await Promise.all([signIn(), signIn('second')])
    const statuses = responses.map((response) => response.status).sort()

    expect(statuses).toEqual([200, 409])
    const successIndex = responses.findIndex(
      (response) => response.status === 200,
    )
    const users = await db.select().from(schema.users)
    const accounts = await db.select().from(schema.authAccounts)
    expect(users).toHaveLength(1)
    expect(accounts).toMatchObject([
      {
        provider,
        providerAccountId: ['google-user-1', 'google-user-2'][successIndex],
        userId: users[0].id,
      },
    ])
    expect(app.jwt.verify(responses[successIndex].body.token)).toMatchObject({
      sub: users[0].id,
    })
    expect(responses[1 - successIndex].body).toEqual({
      message: 'A user with this email already exists',
    })
  })
})
