import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createTestApp } from '../../helpers/app.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeInvite,
  makeOrganization,
  makeUser,
} from '../../helpers/factories.ts'

describe('GET /invites', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    await app.close()
  })

  it('should be able to get invite details', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)

    const { code } = await makeInvite(org.id, owner.id, 'invited@example.com')

    const response = await supertest(app.server).get(`/invites?code=${code}`)

    expect(response.status).toBe(200)
    expect(response.body.invite).toMatchObject({
      email: 'invited@example.com',
      role: 'member',
      status: 'pending',
      org: { name: org.name },
      author: { name: owner.name },
    })
  })

  it('should not be able to get invite with invalid code', async () => {
    const response = await supertest(app.server).get(
      '/invites?code=invalidcode',
    )

    expect(response.status).toBe(404)
  })

  it.each([
    'pending',
    'expired',
    'accepted',
    'rejected',
  ] as const)('keeps the public lookup available for an overdue invite with stored status %s', async (status) => {
    const owner = await makeUser({
      avatarUrl: 'https://example.com/avatar.png',
    })
    const org = await makeOrganization(owner.id)
    const expiresAt = new Date(Date.now() - 60_000)
    const { invite, code } = await makeInvite(
      org.id,
      owner.id,
      'invited@example.com',
      {
        status,
        expiresAt,
      },
    )

    const response = await app.inject({ url: '/invites', query: { code } })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({
      invite: {
        id: invite.id,
        email: invite.email,
        role: invite.role,
        status,
        expiresAt: expiresAt.toISOString(),
        createdAt: invite.createdAt.toISOString(),
        author: { id: owner.id, name: owner.name, avatarUrl: owner.avatarUrl },
        org: { name: org.name },
      },
    })
  })
})
