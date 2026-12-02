import { and, eq } from 'drizzle-orm'
import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import * as emailsModule from '../../../lib/mail/index.ts'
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

describe('POST /orgs/:slug/invites', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    vi.clearAllMocks()
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    await app.close()
  })

  it('should be able to create an invite', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .post(`/orgs/${org.slug}/invites`)
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'invited@example.com', role: 'member' })

    expect(response.status).toBe(201)
    expect(response.body).toHaveProperty('inviteId')
    expect(emailsModule.emails.sendInviteEmail).toHaveBeenCalledOnce()
    expect(emailsModule.emails.sendInviteEmail).toHaveBeenCalledWith({
      to: 'invited@example.com',
      code: expect.any(String),
      orgName: org.name,
      authorName: user.name,
      role: 'member',
    })
  })

  it('preserves the invite on delivery failure and rejects another create for the same address', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const token = await authenticate(app)
    const sendInvite = vi.mocked(emailsModule.emails.sendInviteEmail)
    sendInvite.mockResolvedValueOnce(false)

    const email = 'invited@example.com'
    const create = (role: 'admin' | 'member') =>
      supertest(app.server)
        .post(`/orgs/${org.slug}/invites`)
        .set('Authorization', `Bearer ${token}`)
        .send({ email, role })
    const failure = await create('member')

    expect(failure.status).toBe(502)
    expect(failure.body).toEqual({
      inviteId: expect.any(String),
      message: 'Invite created, but email delivery could not be confirmed',
    })
    expect(sendInvite).toHaveBeenCalledOnce()
    const [{ code }] = sendInvite.mock.calls[0]
    const storedInvites = () =>
      db
        .select()
        .from(schema.invites)
        .where(
          and(
            eq(schema.invites.orgId, org.id),
            eq(schema.invites.email, email),
          ),
        )
    const [invite] = await storedInvites()
    expect(invite).toMatchObject({
      id: failure.body.inviteId,
      tokenHash: hashToken(code),
      status: 'pending',
      role: 'member',
    })

    const duplicate = await create('admin')

    expect(duplicate.status).toBe(409)
    expect(duplicate.body).toEqual({
      message: 'An invite already exists for this email',
    })
    expect(await storedInvites()).toEqual([invite])
    expect(sendInvite).toHaveBeenCalledOnce()

    const revocation = await supertest(app.server)
      .delete(`/orgs/${org.slug}/invites/${invite.id}`)
      .set('Authorization', `Bearer ${token}`)
    expect(revocation.status).toBe(204)

    const replacement = await create('admin')

    expect(replacement.status).toBe(201)
    expect(replacement.body.inviteId).not.toBe(invite.id)
    expect(sendInvite).toHaveBeenCalledTimes(2)
    const [{ code: replacementCode }] = sendInvite.mock.calls[1]
    expect(replacementCode).not.toBe(code)
    expect(await storedInvites()).toEqual([
      expect.objectContaining({
        id: replacement.body.inviteId,
        tokenHash: hashToken(replacementCode),
        role: 'admin',
      }),
    ])
  })

  it('creates one invite and sends one email for concurrent requests to the same address', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const token = await authenticate(app)

    const create = () =>
      supertest(app.server)
        .post(`/orgs/${org.slug}/invites`)
        .set('Authorization', `Bearer ${token}`)
        .send({ email: 'invited@example.com', role: 'member' })
    const results = await Promise.all([create(), create()])

    expect(results.map(({ status }) => status).sort()).toEqual([201, 409])
    expect(emailsModule.emails.sendInviteEmail).toHaveBeenCalledOnce()
    expect(
      await db
        .select()
        .from(schema.invites)
        .where(eq(schema.invites.orgId, org.id)),
    ).toEqual([
      expect.objectContaining({
        id: results.find(({ status }) => status === 201)?.body.inviteId,
        status: 'pending',
      }),
    ])
  })

  it('should not be able to create a duplicate invite', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    await makeInvite(org.id, user.id, 'invited@example.com')

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .post(`/orgs/${org.slug}/invites`)
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'invited@example.com', role: 'member' })

    expect(response.status).toBe(409)
    expect(emailsModule.emails.sendInviteEmail).not.toHaveBeenCalled()
  })

  it('should not be able to invite an existing member', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    const member = await makeUser({ email: 'member@example.com' })
    await makeMember(member.id, org.id, 'member')

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .post(`/orgs/${org.slug}/invites`)
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'member@example.com', role: 'member' })

    expect(response.status).toBe(409)
  })

  it('should not be able to create an invite as MEMBER', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)

    const member = await makeUser({ email: 'member@example.com' })
    await makeMember(member.id, org.id, 'member')

    const token = await authenticate(app, 'member@example.com')

    const response = await supertest(app.server)
      .post(`/orgs/${org.slug}/invites`)
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'invited@example.com', role: 'member' })

    expect(response.status).toBe(401)
  })

  it('should not be able to create an invite without authentication', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    const response = await supertest(app.server)
      .post(`/orgs/${org.slug}/invites`)
      .send({ email: 'invited@example.com', role: 'member' })

    expect(response.status).toBe(401)
  })
})
