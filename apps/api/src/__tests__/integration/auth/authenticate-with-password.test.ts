import * as bcrypt from 'bcryptjs'
import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestApp } from '../../helpers/app.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import { makeUser } from '../../helpers/factories.ts'

vi.mock('bcryptjs', { spy: true })

describe('POST /sessions', () => {
  const createdAt = new Date('2026-07-01T15:00:00.000Z')
  const gracePeriodEndsAt = new Date('2026-07-01T16:00:00.000Z')
  const justBeforeGracePeriodEnds = new Date(gracePeriodEndsAt.getTime() - 1)
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    vi.useRealTimers()
    vi.clearAllMocks()
    await app.close()
  })

  it('should be able to authenticate with valid credentials', async () => {
    await makeUser()

    const response = await supertest(app.server).post('/sessions').send({
      email: 'john@example.com',
      password: '12345678',
    })

    expect(response.status).toBe(200)
    expect(response.body).toHaveProperty('token')
    expect(typeof response.body.token).toBe('string')
  })

  it.each([
    { account: 'unknown', password: '12345678' },
    { account: 'passwordless', password: '12345678' },
    { account: 'verified', password: 'wrong-password' },
    { account: 'unverified', password: 'wrong-password' },
  ])('rejects invalid credentials for a $account account after one bcrypt comparison', async ({
    account,
    password,
  }) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(gracePeriodEndsAt)

    if (account !== 'unknown') {
      await makeUser({
        createdAt,
        emailVerifiedAt: account === 'verified' ? createdAt : null,
        ...(account === 'passwordless' ? { passwordHash: null } : {}),
      })
    }

    const compare = vi.mocked(bcrypt.compare)
    const response = await supertest(app.server).post('/sessions').send({
      email: 'john@example.com',
      password,
    })

    expect(response.status).toBe(400)
    expect(response.body).toEqual({ message: 'Invalid credentials' })
    expect(compare).toHaveBeenCalledTimes(1)
    const [attemptedPassword, bcryptHash] = compare.mock.calls[0]
    expect(attemptedPassword).toBe(password)
    expect(bcrypt.getRounds(bcryptHash)).toBe(8)
  })

  it('allows login just before one hour and requires verification at exactly one hour', async () => {
    await makeUser({ emailVerifiedAt: null, createdAt })
    vi.useFakeTimers({ toFake: ['Date'] })

    vi.setSystemTime(justBeforeGracePeriodEnds)
    const before = await supertest(app.server).post('/sessions').send({
      email: 'john@example.com',
      password: '12345678',
    })
    expect(before.status).toBe(200)
    expect(before.body.token).toEqual(expect.any(String))

    vi.setSystemTime(gracePeriodEndsAt)
    const at = await supertest(app.server).post('/sessions').send({
      email: 'john@example.com',
      password: '12345678',
    })
    expect(at.status).toBe(403)
    expect(at.body).toEqual({ message: 'Email verification is required' })
  })

  it('enforces the same one-hour grace period for an existing session', async () => {
    const user = await makeUser({ emailVerifiedAt: null, createdAt })
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(justBeforeGracePeriodEnds)

    const login = await supertest(app.server).post('/sessions').send({
      email: user.email,
      password: '12345678',
    })
    expect(login.status).toBe(200)
    const authorization = `Bearer ${login.body.token}`

    const before = await supertest(app.server)
      .get('/me')
      .set('Authorization', authorization)
    expect(before.status).toBe(200)
    expect(before.body.user.id).toBe(user.id)

    vi.setSystemTime(gracePeriodEndsAt)
    const at = await supertest(app.server)
      .get('/me')
      .set('Authorization', authorization)
    expect(at.status).toBe(403)
    expect(at.body).toEqual({ message: 'Email verification required' })
  })
})
