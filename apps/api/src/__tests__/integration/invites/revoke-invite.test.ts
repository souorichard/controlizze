// src/__tests__/integration/invites/revoke-invite.test.ts
import { eq } from 'drizzle-orm'
import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { createTestApp } from '../../helpers/app.ts'
import { authenticate } from '../../helpers/auth.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeInvite,
  makeMember,
  makeOrganization,
  makeUser,
} from '../../helpers/factories.ts'

describe('DELETE /orgs/:slug/invites/:inviteId', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    await app.close()
  })

  it('should be able to revoke an invite', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)

    const { invite } = await makeInvite(org.id, owner.id, 'invited@example.com')

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .delete(`/orgs/${org.slug}/invites/${invite.id}`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(204)
  })

  it('should not be able to revoke a non existing invite', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .delete(`/orgs/${org.slug}/invites/00000000-0000-0000-0000-000000000000`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(404)
  })

  it('returns 404 and preserves an invite from another organization', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)
    const otherOrg = await makeOrganization(owner.id, { slug: 'other-org' })
    const { invite } = await makeInvite(
      otherOrg.id,
      owner.id,
      'invited@example.com',
    )
    const token = await authenticate(app)

    const response = await supertest(app.server)
      .delete(`/orgs/${org.slug}/invites/${invite.id}`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ message: 'Invite not found' })
    expect(
      await db
        .select()
        .from(schema.invites)
        .where(eq(schema.invites.id, invite.id)),
    ).toEqual([invite])
  })

  it('should not be able to revoke an invite as MEMBER', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)

    const { invite } = await makeInvite(org.id, owner.id, 'invited@example.com')

    const member = await makeUser({ email: 'member@example.com' })
    await makeMember(member.id, org.id, 'member')

    const token = await authenticate(app, 'member@example.com')

    const response = await supertest(app.server)
      .delete(`/orgs/${org.slug}/invites/${invite.id}`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(403)
  })

  it('should not be able to revoke an invite without authentication', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)

    const { invite } = await makeInvite(org.id, owner.id, 'invited@example.com')

    const response = await supertest(app.server).delete(
      `/orgs/${org.slug}/invites/${invite.id}`,
    )

    expect(response.status).toBe(401)
  })
})
