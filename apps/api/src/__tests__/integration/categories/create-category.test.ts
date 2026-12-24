import { eq } from 'drizzle-orm'
import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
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

describe('POST /orgs/:slug/categories', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    await app.close()
  })

  it('should be able to create a category', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .post(`/orgs/${org.slug}/categories`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Food', color: '#ff0000', type: 'expense' })

    expect(response.status).toBe(201)
    expect(response.body).toHaveProperty('categoryId')
  })

  it('trims names and allows distinct categories with the same slug', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const token = await authenticate(app)
    const categories = [
      { name: 'Café  e chá!', color: 'var(--chart-20)' },
      { name: 'Cafe e cha?', color: '#Ab01' },
    ]

    for (const category of categories) {
      const response = await app.inject({
        method: 'POST',
        url: `/orgs/${org.slug}/categories`,
        headers: { authorization: `Bearer ${token}` },
        payload: { ...category, name: `  ${category.name}  ` },
      })
      expect(response.statusCode).toBe(201)
    }

    const stored = await db.query.categories.findMany({
      where: eq(schema.categories.orgId, org.id),
      columns: { name: true, color: true, slug: true },
    })
    expect(stored).toHaveLength(2)
    expect(stored).toEqual(
      expect.arrayContaining(
        categories.map((category) => ({ ...category, slug: 'cafe-e-cha' })),
      ),
    )
  })

  it.each([
    { name: '  ', color: '#fff', field: 'name' },
    { name: '...!?', color: '#fff', field: 'name' },
    { name: 'Food', color: 'var(--chart-21)', field: 'color' },
  ])('rejects invalid $field before inserting a category', async ({
    field,
    ...payload
  }) => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const token = await authenticate(app)
    const response = await app.inject({
      method: 'POST',
      url: `/orgs/${org.slug}/categories`,
      headers: { authorization: `Bearer ${token}` },
      payload,
    })

    expect(response.statusCode).toBe(400)
    expect(response.json().errors).toMatchObject([{ path: [field] }])
    await expect(
      db.query.categories.findMany({
        where: eq(schema.categories.orgId, org.id),
      }),
    ).resolves.toEqual([])
  })

  it('should not be able to create a category without authentication', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    const response = await supertest(app.server)
      .post(`/orgs/${org.slug}/categories`)
      .send({ name: 'Food', color: '#ff0000', type: 'expense' })

    expect(response.status).toBe(401)
  })

  it('should not be able to create a category as MEMBER', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)

    const member = await makeUser({ email: 'member@example.com' })
    await makeMember(member.id, org.id, 'member')

    const token = await authenticate(app, 'member@example.com', '12345678')

    const response = await supertest(app.server)
      .post(`/orgs/${org.slug}/categories`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Food', color: '#ff0000', type: 'expense' })

    expect(response.status).toBe(403)
  })
})
