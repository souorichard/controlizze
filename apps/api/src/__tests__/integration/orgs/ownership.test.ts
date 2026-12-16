import { and, eq } from 'drizzle-orm'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { createTestApp } from '../../helpers/app.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeMember,
  makeOrganization,
  makeUser,
} from '../../helpers/factories.ts'

describe('Organization ownership', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>
  const { members, organizations, users } = schema

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    await app.close()
  })

  function headers(userId: string) {
    return { authorization: `Bearer ${app.jwt.sign({ sub: userId })}` }
  }

  async function setup() {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)
    const admin = await makeUser({ email: 'admin@example.com' })
    const member = await makeUser({ email: 'member@example.com' })
    const billing = await makeUser({ email: 'billing@example.com' })
    const adminLink = await makeMember(admin.id, org.id, 'admin')
    const memberLink = await makeMember(member.id, org.id, 'member')
    const billingLink = await makeMember(billing.id, org.id, 'billing')
    const [ownerLink] = await db
      .select()
      .from(members)
      .where(and(eq(members.orgId, org.id), eq(members.userId, owner.id)))
    const url = `/orgs/${org.slug}`
    return {
      owner,
      org,
      admin,
      member,
      billing,
      ownerLink,
      adminLink,
      memberLink,
      billingLink,
      url,
    }
  }

  it('restricts organization editing and member management using the current and requested roles', async () => {
    const {
      owner,
      admin,
      member,
      billing,
      ownerLink,
      adminLink,
      memberLink,
      billingLink,
      url,
    } = await setup()

    for (const actor of [admin, member, billing]) {
      const response = await app.inject({
        method: 'PATCH',
        url: `${url}/name`,
        headers: headers(actor.id),
        payload: { name: 'New name' },
      })
      expect(response.statusCode).toBe(403)
      expect(
        (
          await app.inject({
            method: 'DELETE',
            url,
            headers: headers(actor.id),
          })
        ).statusCode,
      ).toBe(403)
    }

    const update = (actorId: string, memberId: string, role: string) =>
      app.inject({
        method: 'PUT',
        url: `${url}/members/${memberId}`,
        headers: headers(actorId),
        payload: { role },
      })
    const remove = (actorId: string, memberId: string) =>
      app.inject({
        method: 'DELETE',
        url: `${url}/members/${memberId}`,
        headers: headers(actorId),
      })

    expect((await update(admin.id, memberLink.id, 'admin')).statusCode).toBe(
      403,
    )
    expect((await update(admin.id, adminLink.id, 'billing')).statusCode).toBe(
      403,
    )
    expect((await remove(admin.id, adminLink.id)).statusCode).toBe(403)
    expect((await update(owner.id, ownerLink.id, 'member')).statusCode).toBe(
      403,
    )
    expect((await remove(owner.id, ownerLink.id)).statusCode).toBe(403)
    expect((await update(owner.id, billingLink.id, 'owner')).statusCode).toBe(
      400,
    )
    expect((await update(admin.id, memberLink.id, 'billing')).statusCode).toBe(
      204,
    )
    expect((await update(owner.id, memberLink.id, 'admin')).statusCode).toBe(
      204,
    )
    expect((await update(admin.id, memberLink.id, 'member')).statusCode).toBe(
      403,
    )
    expect((await remove(admin.id, memberLink.id)).statusCode).toBe(403)
    expect((await update(owner.id, adminLink.id, 'member')).statusCode).toBe(
      204,
    )
    expect((await remove(owner.id, memberLink.id)).statusCode).toBe(204)
    expect((await remove(admin.id, billingLink.id)).statusCode).toBe(403)
  })

  it('limits Billing to organization details, its membership and leaving', async () => {
    const { owner, billing, url } = await setup()
    const get = (path: string) =>
      app.inject({ url: `${url}${path}`, headers: headers(billing.id) })
    const org = await get('')
    expect(org.statusCode).toBe(200)
    expect(org.json().org).toMatchObject({ ownerId: owner.id })
    expect(org.json().org).not.toHaveProperty('ownerMembershipRole')
    const membership = await get('/membership')
    expect(membership.statusCode).toBe(200)
    expect(membership.json().membership).toMatchObject({
      role: 'billing',
      userId: billing.id,
    })

    for (const path of [
      '/members',
      '/invites',
      '/transactions',
      '/recurrences',
      '/categories',
      '/metrics/transactions-amount?type=expense',
      '/metrics/pending-transactions',
      '/metrics/transactions-balance',
      '/metrics/transactions-per-month',
      '/metrics/top-expense-categories',
      '/metrics/monthly-balance',
      '/metrics/recent-transactions',
    ]) {
      expect((await get(path)).statusCode, path).toBe(403)
    }
    expect(
      (
        await app.inject({
          method: 'DELETE',
          url: `${url}/leave`,
          headers: headers(billing.id),
        })
      ).statusCode,
    ).toBe(204)
    expect((await get('/membership')).statusCode).toBe(403)
  })

  it('restricts administrative invites to the owner and hides them from other admins', async () => {
    const { owner, admin, url } = await setup()
    const create = (actorId: string, role: string, email: string) =>
      app.inject({
        method: 'POST',
        url: `${url}/invites`,
        headers: headers(actorId),
        payload: { role, email },
      })
    expect(
      (await create(admin.id, 'admin', 'other@example.com')).statusCode,
    ).toBe(403)
    expect(
      (await create(owner.id, 'owner', 'other@example.com')).statusCode,
    ).toBe(400)
    const administrative = await create(owner.id, 'admin', 'other@example.com')
    expect(administrative.statusCode).toBe(201)
    expect(
      (await create(admin.id, 'billing', 'billing-invite@example.com'))
        .statusCode,
    ).toBe(201)

    const list = await app.inject({
      url: `${url}/invites`,
      headers: headers(admin.id),
    })
    expect(list.statusCode).toBe(200)
    expect(list.json()).toMatchObject({
      invites: [{ role: 'billing' }],
      meta: { total: 1 },
    })
    const inviteUrl = `${url}/invites/${administrative.json().inviteId}`
    expect(
      (
        await app.inject({
          method: 'DELETE',
          url: inviteUrl,
          headers: headers(admin.id),
        })
      ).statusCode,
    ).toBe(403)
    expect(
      (
        await app.inject({
          method: 'DELETE',
          url: inviteUrl,
          headers: headers(owner.id),
        })
      ).statusCode,
    ).toBe(204)
  })

  it('returns 204 without changing rows for an authorized self-transfer', async () => {
    const { owner, admin, org, url } = await setup()
    const transferToSelf = (id: string) =>
      app.inject({
        method: 'PATCH',
        url: `${url}/owner`,
        headers: headers(id),
        payload: { transferToUserId: id },
      })
    const storedMembers = await db
      .select()
      .from(members)
      .where(eq(members.orgId, org.id))
    expect((await transferToSelf(owner.id)).statusCode).toBe(204)
    expect((await transferToSelf(admin.id)).statusCode).toBe(403)
    expect(
      await db.select().from(members).where(eq(members.orgId, org.id)),
    ).toEqual(storedMembers)
    expect(
      await db.select().from(organizations).where(eq(organizations.id, org.id)),
    ).toEqual([org])
  })

  it('permits only one of two concurrent transfers from the same owner', async () => {
    const { owner, member, billing, org, url } = await setup()
    const transfers = await Promise.all(
      [member, billing].map((recipient) =>
        app.inject({
          method: 'PATCH',
          url: `${url}/owner`,
          headers: headers(owner.id),
          payload: { transferToUserId: recipient.id },
        }),
      ),
    )
    expect(transfers.map(({ statusCode }) => statusCode).sort()).toEqual([
      204, 403,
    ])
    const winningId = transfers[0].statusCode === 204 ? member.id : billing.id
    const [stored] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.id, org.id))
    expect(stored.ownerId).toBe(winningId)
    const roles = await db
      .select({ userId: members.userId, role: members.role })
      .from(members)
      .where(eq(members.orgId, org.id))
    expect(roles).toEqual(
      expect.arrayContaining([
        { userId: winningId, role: 'admin' },
        { userId: owner.id, role: 'admin' },
      ]),
    )
  })

  it.each([
    'leave',
    'remove',
    'demote',
  ] as const)('serializes a transfer against %s', async (operation) => {
    const { owner, member, memberLink, org, url } = await setup()
    const transfer = app.inject({
      method: 'PATCH',
      url: `${url}/owner`,
      headers: headers(owner.id),
      payload: { transferToUserId: member.id },
    })
    const change =
      operation === 'leave'
        ? app.inject({
            method: 'DELETE',
            url: `${url}/leave`,
            headers: headers(member.id),
          })
        : app.inject({
            method: operation === 'remove' ? 'DELETE' : 'PUT',
            url: `${url}/members/${memberLink.id}`,
            headers: headers(owner.id),
            ...(operation === 'demote' && { payload: { role: 'billing' } }),
          })
    const [transferResponse, changeResponse] = await Promise.all([
      transfer,
      change,
    ])
    const transferred = transferResponse.statusCode === 204
    expect(transferResponse.statusCode).toBe(
      operation === 'demote' || transferred ? 204 : 400,
    )
    if (operation === 'demote') {
      expect([204, 403]).toContain(changeResponse.statusCode)
    } else {
      expect(changeResponse.statusCode).toBe(transferred ? 403 : 204)
    }
    const [stored] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.id, org.id))
    expect(stored.ownerId).toBe(transferred ? member.id : owner.id)
    const [membership] = await db
      .select()
      .from(members)
      .where(and(eq(members.orgId, org.id), eq(members.userId, stored.ownerId)))
    expect(membership.role).toBe('admin')
  })

  it('returns 409 while the account owns organizations and allows deletion after transfer', async () => {
    const { owner, member, org, url } = await setup()
    const removeAccount = () =>
      app.inject({ method: 'DELETE', url: '/me', headers: headers(owner.id) })
    const blocked = await removeAccount()
    expect(blocked.statusCode).toBe(409)
    expect(blocked.json()).toMatchObject({ message: expect.any(String) })
    expect(
      await db.select().from(organizations).where(eq(organizations.id, org.id)),
    ).toHaveLength(1)
    expect(
      (
        await app.inject({
          method: 'PATCH',
          url: `${url}/owner`,
          headers: headers(owner.id),
          payload: { transferToUserId: member.id },
        })
      ).statusCode,
    ).toBe(204)
    expect((await removeAccount()).statusCode).toBe(204)
    expect(
      await db.select().from(users).where(eq(users.id, owner.id)),
    ).toHaveLength(0)
  })

  it('rolls back invalid ownership at commit after executing the transaction body', async () => {
    const { ownerLink, member, org } = await setup()
    for (const applyChange of [
      async (tx: Parameters<Parameters<typeof db.transaction>[0]>[0]) =>
        tx.delete(members).where(eq(members.id, ownerLink.id)),
      async (tx: Parameters<Parameters<typeof db.transaction>[0]>[0]) =>
        tx
          .update(members)
          .set({ role: 'billing' })
          .where(eq(members.id, ownerLink.id)),
      async (tx: Parameters<Parameters<typeof db.transaction>[0]>[0]) =>
        tx
          .update(organizations)
          .set({ ownerId: member.id })
          .where(eq(organizations.id, org.id)),
    ]) {
      let executed = false
      await expect(
        db.transaction(async (tx) => {
          await applyChange(tx)
          executed = true
        }),
      ).rejects.toMatchObject({
        cause: {
          code: '23503',
          constraint: 'organizations_owner_admin_membership_fk',
        },
      })
      expect(executed).toBe(true)
    }
    expect(
      await db.select().from(organizations).where(eq(organizations.id, org.id)),
    ).toEqual([org])
    expect(
      await db.select().from(members).where(eq(members.id, ownerLink.id)),
    ).toEqual([ownerLink])
  })

  it('keeps ownership and membership targets scoped to the authorized organization', async () => {
    const { owner, admin, member, url } = await setup()
    const foreignOrg = await makeOrganization(admin.id, { slug: 'other-org' })
    const foreignLink = await makeMember(member.id, foreignOrg.id)
    expect(
      (
        await app.inject({
          method: 'PUT',
          url: `${url}/members/${foreignLink.id}`,
          headers: headers(owner.id),
          payload: { role: 'admin' },
        })
      ).statusCode,
    ).toBe(404)
    const foreignUser = await makeUser({ email: 'foreign@example.com' })
    await makeMember(foreignUser.id, foreignOrg.id)
    expect(
      (
        await app.inject({
          method: 'PATCH',
          url: `${url}/owner`,
          headers: headers(owner.id),
          payload: { transferToUserId: foreignUser.id },
        })
      ).statusCode,
    ).toBe(400)
    expect(
      await db.select().from(members).where(eq(members.id, foreignLink.id)),
    ).toEqual([foreignLink])
  })

  it('publishes the roles, ownership metadata and authorization responses in OpenAPI', async () => {
    const response = await app.inject({ url: '/docs/openapi.json' })
    expect(response.statusCode).toBe(200)
    const doc = response.json()
    const roles =
      doc.paths['/orgs/{slug}/members/{memberId}/'].put.requestBody.content[
        'application/json'
      ].schema.properties.role.enum
    expect(roles).toEqual(['admin', 'member', 'billing'])
    expect(doc.paths['/me/'].delete.responses).toHaveProperty('409')
    expect(
      doc.paths['/orgs/{slug}/metrics/monthly-balance/'].get.responses,
    ).toHaveProperty('403')
    expect(
      doc.paths['/orgs/{slug}/membership/'].get.responses['200'].content[
        'application/json'
      ].schema.properties.organization.properties,
    ).toHaveProperty('ownerId')
  })
})
