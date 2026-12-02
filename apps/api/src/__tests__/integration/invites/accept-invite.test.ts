import dayjs from 'dayjs'
import { and, eq } from 'drizzle-orm'
import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { hashToken } from '../../../utils/hash-token.ts'
import { createTestApp } from '../../helpers/app.ts'
import { authenticate } from '../../helpers/auth.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeInvite,
  makeMember,
  makeOrganization,
  makeUser,
} from '../../helpers/factories.ts'

describe('POST /invites/accept', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await app.close()
  })

  function readMembership(orgId: string, userId: string) {
    return db
      .select()
      .from(schema.members)
      .where(
        and(eq(schema.members.orgId, orgId), eq(schema.members.userId, userId)),
      )
  }

  it('should be able to accept an invite', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)
    const member = await makeUser({ email: 'member@example.com' })

    const { code } = await makeInvite(org.id, owner.id, member.email, {
      role: 'admin',
    })

    const token = await authenticate(app, 'member@example.com')

    const response = await supertest(app.server)
      .post(`/invites/accept?code=${code}`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(204)

    const [invite] = await db
      .select({ status: schema.invites.status })
      .from(schema.invites)
      .where(eq(schema.invites.tokenHash, hashToken(code)))

    expect(invite.status).toBe('accepted')
    expect(await readMembership(org.id, member.id)).toEqual([
      expect.objectContaining({ role: 'admin' }),
    ])
  })

  it('allows only one concurrent acceptance and creates one membership', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)
    const member = await makeUser({ email: 'member@example.com' })
    const { invite, code } = await makeInvite(org.id, owner.id, member.email)
    const token = await authenticate(app, member.email)

    const bothRequestsReady = Promise.withResolvers<void>()
    const transaction = db.transaction.bind(db)
    let requestsReady = 0
    vi.spyOn(db, 'transaction').mockImplementation(async (run, config) => {
      requestsReady += 1
      if (requestsReady === 2) bothRequestsReady.resolve()
      await bothRequestsReady.promise
      return transaction(run, config)
    })

    const accept = () =>
      supertest(app.server)
        .post('/invites/accept')
        .query({ code })
        .set('Authorization', `Bearer ${token}`)
    const responses = await Promise.all([accept(), accept()])

    expect(responses.map(({ status }) => status).sort()).toEqual([204, 400])
    expect(responses.find(({ status }) => status === 400)?.body).toEqual({
      message: 'Invalid or expired invite',
    })
    expect(
      await db
        .select()
        .from(schema.invites)
        .where(eq(schema.invites.id, invite.id)),
    ).toEqual([{ ...invite, status: 'accepted' }])
    expect(await readMembership(org.id, member.id)).toEqual([
      expect.objectContaining({ role: invite.role }),
    ])
  })

  it('does not grant membership when the owner revokes the invite during acceptance', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)
    const member = await makeUser({ email: 'member@example.com' })
    const { invite, code } = await makeInvite(org.id, owner.id, member.email)
    const ownerToken = await authenticate(app, owner.email)
    const memberToken = await authenticate(app, member.email)

    const transaction = db.transaction.bind(db)
    let revocationStatus: number | undefined
    vi.spyOn(db, 'transaction').mockImplementationOnce(async (run, config) => {
      const revoked = await supertest(app.server)
        .delete(`/orgs/${org.slug}/invites/${invite.id}`)
        .set('Authorization', `Bearer ${ownerToken}`)

      revocationStatus = revoked.status
      return transaction(run, config)
    })

    const accepted = await supertest(app.server)
      .post('/invites/accept')
      .query({ code })
      .set('Authorization', `Bearer ${memberToken}`)

    expect(revocationStatus).toBe(204)
    expect(accepted.status).toBe(400)
    expect(accepted.body).toEqual({ message: 'Invalid or expired invite' })
    expect(await readMembership(org.id, member.id)).toEqual([])
    expect(
      await db
        .select()
        .from(schema.invites)
        .where(eq(schema.invites.id, invite.id)),
    ).toEqual([])
  })

  it('rolls back the invite transition when inserting the membership fails', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)
    const member = await makeUser({ email: 'member@example.com' })
    const existingMembership = await makeMember(member.id, org.id)
    const { invite, code } = await makeInvite(org.id, owner.id, member.email, {
      role: 'admin',
    })
    const token = await authenticate(app, member.email)
    vi.spyOn(console, 'log').mockImplementation(() => undefined)

    const response = await supertest(app.server)
      .post('/invites/accept')
      .query({ code })
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(500)
    expect(response.body).toEqual({ message: 'Internal server error' })
    expect(await readMembership(org.id, member.id)).toEqual([
      existingMembership,
    ])
    expect(
      await db
        .select()
        .from(schema.invites)
        .where(eq(schema.invites.id, invite.id)),
    ).toEqual([invite])
  })

  it('should not be able to accept an invite with invalid code', async () => {
    await makeUser()
    const token = await authenticate(app)

    const response = await supertest(app.server)
      .post('/invites/accept?code=invalidcode')
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(400)
  })

  it('should not be able to accept an invite belonging to another user', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)

    const { code } = await makeInvite(org.id, owner.id, 'another@example.com')

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .post(`/invites/accept?code=${code}`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(400)
  })

  it('should not be able to accept an expired invite', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)
    const member = await makeUser({ email: 'member@example.com' })

    const { code } = await makeInvite(org.id, owner.id, member.email, {
      expiresAt: dayjs().subtract(1, 'day').toDate(),
    })

    const token = await authenticate(app, 'member@example.com')

    const response = await supertest(app.server)
      .post(`/invites/accept?code=${code}`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(400)
  })

  it('should not be able to accept an invite without authentication', async () => {
    const response = await supertest(app.server).post(
      '/invites/accept?code=anycode',
    )

    expect(response.status).toBe(401)
  })
})
