import { eq } from 'drizzle-orm'
import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import * as emailsModule from '../../../lib/mail/index.ts'
import { hashToken } from '../../../utils/hash-token.ts'
import { createTestApp } from '../../helpers/app.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import { makeUser } from '../../helpers/factories.ts'

describe('POST /sessions/forgot-password', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    vi.clearAllMocks()
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    await app.close()
  })

  it('should be able to send recovery email when user exists', async () => {
    await makeUser()

    const response = await supertest(app.server)
      .post('/sessions/forgot-password')
      .send({ email: 'john@example.com' })

    expect(response.status).toBe(201)
    expect(emailsModule.emails.sendRecoverPasswordEmail).toHaveBeenCalledOnce()
    expect(emailsModule.emails.sendRecoverPasswordEmail).toHaveBeenCalledWith({
      to: 'john@example.com',
      code: expect.any(String),
      userName: 'John Doe',
    })
  })

  it('returns the same empty response when sending fails and when the account is missing', async () => {
    const user = await makeUser()
    const sendRecovery = vi.mocked(emailsModule.emails.sendRecoverPasswordEmail)
    sendRecovery.mockResolvedValueOnce(false)

    const requestRecovery = (email: string) =>
      supertest(app.server).post('/sessions/forgot-password').send({ email })
    const failedDelivery = await requestRecovery(user.email)
    const missingAccount = await requestRecovery('nobody@example.com')

    expect(failedDelivery.status).toBe(201)
    expect(missingAccount.status).toBe(201)
    expect(failedDelivery.text).toBe('')
    expect(missingAccount.text).toBe('')
    expect(sendRecovery).toHaveBeenCalledOnce()
    const [{ code }] = sendRecovery.mock.calls[0]
    expect(
      await db
        .select()
        .from(schema.tokens)
        .where(eq(schema.tokens.userId, user.id)),
    ).toEqual([
      expect.objectContaining({
        type: 'password_recover',
        tokenHash: hashToken(code),
      }),
    ])
  })

  it('should be able to return 201 even when user does not exist', async () => {
    const response = await supertest(app.server)
      .post('/sessions/forgot-password')
      .send({ email: 'nobody@example.com' })

    expect(response.status).toBe(201)
    expect(emailsModule.emails.sendRecoverPasswordEmail).not.toHaveBeenCalled()
  })
})
