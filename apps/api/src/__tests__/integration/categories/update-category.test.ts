import { eq } from 'drizzle-orm'
import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { createTestApp } from '../../helpers/app.ts'
import { authenticate } from '../../helpers/auth.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeCategory,
  makeMember,
  makeOrganization,
  makeUser,
} from '../../helpers/factories.ts'

describe('PUT /orgs/:slug/categories/:categoryId', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    await app.close()
  })

  it.each([
    '#ff0000',
    '#0000ffCC',
    'var(--chart-1)',
  ])('updates the existing category with color %s', async (color) => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id)

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .put(`/orgs/${org.slug}/categories/${category.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: '  Updated  category  ', color, type: 'income' })

    expect(response.status).toBe(204)
    const stored = await db.query.categories.findMany({
      where: eq(schema.categories.orgId, org.id),
    })
    expect(stored).toEqual([
      {
        ...category,
        name: 'Updated  category',
        slug: 'updated-category',
        color,
      },
    ])
  })

  it.each([
    { name: ' _ ', color: '#fff', field: 'name' },
    { name: 'Updated', color: 'rgb(0 0 0)', field: 'color' },
  ])('rejects invalid $field without changing the category', async ({
    field,
    ...payload
  }) => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id)
    const token = await authenticate(app)
    const response = await app.inject({
      method: 'PUT',
      url: `/orgs/${org.slug}/categories/${category.id}`,
      headers: { authorization: `Bearer ${token}` },
      payload,
    })

    expect(response.statusCode).toBe(400)
    expect(response.json().errors).toMatchObject([{ path: [field] }])
    await expect(
      db.query.categories.findFirst({
        where: eq(schema.categories.id, category.id),
      }),
    ).resolves.toEqual(category)
  })

  it('should not be able to update a category without authentication', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id)

    const response = await supertest(app.server)
      .put(`/orgs/${org.slug}/categories/${category.id}`)
      .send({ name: 'Updated', color: '#0000ff', type: 'income' })

    expect(response.status).toBe(401)
  })

  it('should not be able to update a category as MEMBER', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)
    const category = await makeCategory(owner.id, org.id)

    const member = await makeUser({ email: 'member@example.com' })
    await makeMember(member.id, org.id, 'member')

    const token = await authenticate(app, 'member@example.com')

    const response = await supertest(app.server)
      .put(`/orgs/${org.slug}/categories/${category.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Updated', color: '#0000ff', type: 'income' })

    expect(response.status).toBe(403)
  })
})
