import { eq } from 'drizzle-orm'
import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { createTestApp } from '../../helpers/app.ts'
import { authenticate } from '../../helpers/auth.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeMember,
  makeOrganization,
  makeUser,
} from '../../helpers/factories.ts'

describe('PATCH /orgs/:slug/owner', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    await app.close()
  })

  it('should be able to transfer organization ownership', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)

    const member = await makeUser({ email: 'member@example.com' })
    await makeMember(member.id, org.id, 'member')

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .patch(`/orgs/${org.slug}/owner`)
      .set('Authorization', `Bearer ${token}`)
      .send({ transferToUserId: member.id })

    console.log(response.error)

    expect(response.status).toBe(204)

    const [updatedOrg] = await db
      .select({ ownerId: schema.organizations.ownerId })
      .from(schema.organizations)
      .where(eq(schema.organizations.id, org.id))

    expect(updatedOrg.ownerId).toBe(member.id)
    const roles = await db
      .select({ userId: schema.members.userId, role: schema.members.role })
      .from(schema.members)
      .where(eq(schema.members.orgId, org.id))
    expect(roles).toEqual(
      expect.arrayContaining([
        { userId: owner.id, role: 'admin' },
        { userId: member.id, role: 'admin' },
      ]),
    )
  })

  it('rolls back both membership roles and the organization owner on failure', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)
    const member = await makeUser({ email: 'member@example.com' })
    await makeMember(member.id, org.id, 'member')
    const token = await authenticate(app)

    const transact = db.transaction.bind(db)
    const transaction = vi
      .spyOn(db, 'transaction')
      .mockImplementationOnce((run, config) =>
        transact(async (tx) => {
          await run(tx)
          throw new Error('Transfer failed before commit')
        }, config),
      )

    try {
      const response = await supertest(app.server)
        .patch(`/orgs/${org.slug}/owner`)
        .set('Authorization', `Bearer ${token}`)
        .send({ transferToUserId: member.id })

      expect(response.status).toBe(500)
      expect(response.body).toEqual({ message: 'Internal server error' })
    } finally {
      transaction.mockRestore()
    }

    const [organization] = await db
      .select({ ownerId: schema.organizations.ownerId })
      .from(schema.organizations)
      .where(eq(schema.organizations.id, org.id))
    const roles = await db
      .select({ userId: schema.members.userId, role: schema.members.role })
      .from(schema.members)
      .where(eq(schema.members.orgId, org.id))

    expect(organization.ownerId).toBe(owner.id)
    expect(roles).toEqual(
      expect.arrayContaining([
        { userId: owner.id, role: 'admin' },
        { userId: member.id, role: 'member' },
      ]),
    )
  })

  it('should not be able to transfer ownership to a non member', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)

    const nonMember = await makeUser({ email: 'nonmember@example.com' })

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .patch(`/orgs/${org.slug}/owner`)
      .set('Authorization', `Bearer ${token}`)
      .send({ transferToUserId: nonMember.id })

    expect(response.status).toBe(400)
  })

  it('should not be able to transfer ownership as ADMIN', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)

    const admin = await makeUser({ email: 'admin@example.com' })
    await makeMember(admin.id, org.id, 'admin')

    const member = await makeUser({ email: 'member@example.com' })
    await makeMember(member.id, org.id, 'member')

    const token = await authenticate(app, 'admin@example.com')

    const response = await supertest(app.server)
      .patch(`/orgs/${org.slug}/owner`)
      .set('Authorization', `Bearer ${token}`)
      .send({ transferToUserId: member.id })

    expect(response.status).toBe(403)
  })

  it('should not be able to transfer ownership without authentication', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)

    const member = await makeUser({ email: 'member@example.com' })
    await makeMember(member.id, org.id, 'member')

    const response = await supertest(app.server)
      .patch(`/orgs/${org.slug}/owner`)
      .send({ transferToUserId: member.id })

    expect(response.status).toBe(401)
  })
})
