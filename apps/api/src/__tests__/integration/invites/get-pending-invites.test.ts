import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createTestApp } from '../../helpers/app.ts'
import { authenticate } from '../../helpers/auth.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeInvite,
  makeOrganization,
  makeUser,
} from '../../helpers/factories.ts'

describe('GET /pending-invites', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    await app.close()
  })

  it('should be able to get pending invites', async () => {
    const owner = await makeUser()
    const org1 = await makeOrganization(owner.id)
    const org2 = await makeOrganization(owner.id, {
      slug: 'test-org-2',
      name: 'Test Org 2',
    })

    const member = await makeUser({ email: 'member@example.com' })

    await makeInvite(org1.id, owner.id, member.email)
    await makeInvite(org2.id, owner.id, member.email)

    const token = await authenticate(app, 'member@example.com')

    const response = await supertest(app.server)
      .get('/pending-invites')
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.invites).toHaveLength(2)
  })

  it('should not return accepted or rejected invites', async () => {
    const owner = await makeUser()
    const org1 = await makeOrganization(owner.id)
    const org2 = await makeOrganization(owner.id, {
      slug: 'test-org-2',
      name: 'Test Org 2',
    })
    const org3 = await makeOrganization(owner.id, {
      slug: 'test-org-3',
      name: 'Test Org 3',
    })

    const member = await makeUser({ email: 'member@example.com' })

    await makeInvite(org1.id, owner.id, member.email)
    await makeInvite(org2.id, owner.id, member.email, { status: 'accepted' })
    await makeInvite(org3.id, owner.id, member.email, { status: 'rejected' })

    const token = await authenticate(app, 'member@example.com')

    const response = await supertest(app.server)
      .get('/pending-invites')
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.invites).toHaveLength(1)
  })

  it('should not be able to get pending invites without authentication', async () => {
    const response = await supertest(app.server).get('/pending-invites')

    expect(response.status).toBe(401)
  })

  it.each([
    0, 2,
  ])('requires a verified email for an account created %i hours ago', async (ageInHours) => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)
    const recipient = await makeUser({
      email: 'unverified@example.com',
      emailVerifiedAt: null,
      createdAt: new Date(Date.now() - ageInHours * 60 * 60 * 1000),
    })
    await makeInvite(org.id, owner.id, recipient.email)
    const token = app.jwt.sign({ sub: recipient.id })

    const response = await supertest(app.server)
      .get('/pending-invites')
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(403)
    expect(response.body).toEqual({ message: 'Email verification required' })
  })

  it('documents the authentication and verification responses in OpenAPI', async () => {
    const response = await app.inject({ url: '/docs/openapi.json' })
    expect(response.statusCode).toBe(200)
    expect(response.json()).toMatchObject({
      paths: {
        '/pending-invites/': {
          get: {
            security: [{ bearerAuth: [] }],
            responses: {
              200: { description: expect.any(String) },
              401: { description: expect.any(String) },
              403: {
                content: {
                  'application/json': {
                    schema: { properties: { message: { type: 'string' } } },
                  },
                },
              },
            },
          },
        },
      },
    })
  })
})
