import { eq } from 'drizzle-orm'
import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { emails } from '../../../lib/mail/index.ts'
import { hashToken } from '../../../utils/hash-token.ts'
import { createTestApp } from '../../helpers/app.ts'
import { cleanDatabase } from '../../helpers/db.ts'

describe('POST /accounts', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    vi.clearAllMocks()
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    await app.close()
  })

  it('should be able to create a new account', async () => {
    const response = await supertest(app.server).post('/accounts').send({
      name: 'John Doe',
      email: 'john@example.com',
      password: '12345678',
    })

    expect(response.status).toBe(201)
    expect(emails.sendVerifyEmailEmail).toHaveBeenCalledOnce()
    expect(emails.sendVerifyEmailEmail).toHaveBeenCalledWith({
      to: 'john@example.com',
      code: expect.any(String),
      userName: 'John Doe',
    })
  })

  it('preserves signup and allows verification to be resent after a delivery failure', async () => {
    const sendVerification = vi.mocked(emails.sendVerifyEmailEmail)
    sendVerification.mockResolvedValueOnce(false).mockResolvedValueOnce(true)
    const email = 'john@example.com'
    const created = await supertest(app.server).post('/accounts').send({
      name: 'John Doe',
      email,
      password: '12345678',
    })

    expect(created.status).toBe(201)
    expect(created.text).toBe('')
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email))
    expect(user.emailVerifiedAt).toBeNull()
    const [{ code: signupCode }] = sendVerification.mock.calls[0]

    const resent = await supertest(app.server)
      .post('/sessions/resend-verification')
      .send({ email })

    expect(resent.status).toBe(201)
    expect(resent.text).toBe('')
    expect(sendVerification).toHaveBeenCalledTimes(2)
    const [{ code: verificationCode }] = sendVerification.mock.calls[1]
    expect(verificationCode).not.toBe(signupCode)
    expect(
      await db
        .select()
        .from(schema.tokens)
        .where(eq(schema.tokens.userId, user.id)),
    ).toEqual([
      expect.objectContaining({
        type: 'EMAIL_VERIFICATION',
        tokenHash: hashToken(verificationCode),
      }),
    ])

    const verified = await supertest(app.server)
      .post('/sessions/verify-email')
      .query({ code: verificationCode })
    expect(verified.status).toBe(204)
  })

  it('should not be able to create account with duplicate email', async () => {
    await supertest(app.server).post('/accounts').send({
      name: 'John Doe',
      email: 'john@example.com',
      password: '12345678',
    })

    const response = await supertest(app.server).post('/accounts').send({
      name: 'John Doe',
      email: 'john@example.com',
      password: '12345678',
    })

    expect(response.status).toBe(409)
  })

  it('should not be able to create account with invalid email', async () => {
    const response = await supertest(app.server).post('/accounts').send({
      name: 'John Doe',
      email: 'invalid-email',
      password: '12345678',
    })

    expect(response.status).toBe(400)
  })

  it('should not be able to create account with short password', async () => {
    const response = await supertest(app.server).post('/accounts').send({
      name: 'John Doe',
      email: 'john@example.com',
      password: '123',
    })

    expect(response.status).toBe(400)
  })
})
