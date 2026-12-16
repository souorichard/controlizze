import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { createSlug } from '../../../utils/create-slug.ts'
import { createTestApp } from '../../helpers/app.ts'
import { authenticate } from '../../helpers/auth.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeCategory,
  makeOrganization,
  makeTransaction,
  makeUser,
} from '../../helpers/factories.ts'

const emptyUsage = {
  transactionsCount: 0,
  incomesCount: 0,
  expensesCount: 0,
  isLastUsed: false,
}

describe('GET /orgs/:slug/categories', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    await app.close()
  })

  it('should be able to get categories', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    await db.insert(schema.categories).values([
      {
        name: 'Food',
        slug: createSlug('Food'),
        color: '#ff0000',
        ownerId: user.id,
        orgId: org.id,
      },
      {
        name: 'Salary',
        slug: createSlug('Salary'),
        color: '#00ff00',
        ownerId: user.id,
        orgId: org.id,
      },
    ])

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/categories`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.categories).toEqual([
      expect.objectContaining(emptyUsage),
      expect.objectContaining(emptyUsage),
    ])
    expect(response.body.meta).toMatchObject({
      page: 1,
      perPage: 10,
      total: 2,
      totalPages: 1,
    })
  })

  it('should be able to filter categories by name', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    await db.insert(schema.categories).values([
      {
        name: 'Food',
        slug: createSlug('Food'),
        color: '#ff0000',
        ownerId: user.id,
        orgId: org.id,
      },
      {
        name: 'Salary',
        slug: createSlug('Salary'),
        color: '#00ff00',
        ownerId: user.id,
        orgId: org.id,
      },
    ])

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/categories?name=sal`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.categories).toHaveLength(1)
    expect(response.body.categories[0].name).toBe('Salary')
  })

  it('counts paid and pending transactions and chooses the last use by creation time', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const food = await makeCategory(user.id, org.id)
    const salary = await makeCategory(user.id, org.id, {
      name: 'Salary',
      slug: 'salary',
    })
    const token = await authenticate(app)

    await makeTransaction(user.id, org.id, {
      categoryId: food.id,
      type: 'expense',
      status: 'paid',
      createdAt: new Date('2026-11-01T12:00:00Z'),
      transactionDate: new Date('2026-12-01T12:00:00Z'),
    })
    await makeTransaction(user.id, org.id, {
      categoryId: food.id,
      type: 'income',
      status: 'pending',
      createdAt: new Date('2026-11-02T12:00:00Z'),
      transactionDate: new Date('2026-11-02T12:00:00Z'),
    })
    await makeTransaction(user.id, org.id, {
      categoryId: salary.id,
      type: 'income',
      status: 'paid',
      createdAt: new Date('2026-11-03T12:00:00Z'),
      transactionDate: new Date('2026-10-01T12:00:00Z'),
    })
    await makeTransaction(user.id, org.id, {
      categoryId: food.id,
      type: 'income',
      status: 'canceled',
      createdAt: new Date('2026-11-04T12:00:00Z'),
    })
    await makeTransaction(user.id, org.id, {
      categoryId: null,
      createdAt: new Date('2026-11-05T12:00:00Z'),
    })

    const query = vi.spyOn(db.$client, 'query')
    try {
      const response = await supertest(app.server)
        .get(`/orgs/${org.slug}/categories`)
        .set('Authorization', `Bearer ${token}`)

      expect(response.status).toBe(200)
      expect(response.body.categories).toHaveLength(2)
      expect(response.body.categories).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: food.id,
            transactionsCount: 2,
            incomesCount: 1,
            expensesCount: 1,
            isLastUsed: false,
          }),
          expect.objectContaining({
            id: salary.id,
            transactionsCount: 1,
            incomesCount: 1,
            expensesCount: 0,
            isLastUsed: true,
          }),
        ]),
      )
      const categoryQueries = query.mock.calls.filter(
        ([config]: [string | { text: string }]) => {
          const statement = typeof config === 'string' ? config : config.text
          return statement.includes('"categories"')
        },
      )
      expect(categoryQueries).toHaveLength(2)
    } finally {
      query.mockRestore()
    }
  })

  it('returns zero usage when the organization has no eligible transactions', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id)
    await makeTransaction(user.id, org.id, {
      categoryId: category.id,
      status: 'canceled',
    })
    await makeTransaction(user.id, org.id, {
      categoryId: null,
      status: 'pending',
    })
    const token = await authenticate(app)

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/categories`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.categories).toEqual([
      expect.objectContaining({ id: category.id, ...emptyUsage }),
    ])
  })

  it('breaks transaction ties by ID before applying category filters or pagination', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const food = await makeCategory(user.id, org.id, {
      createdAt: new Date('2026-10-02T12:00:00Z'),
    })
    const salary = await makeCategory(user.id, org.id, {
      name: 'Salary',
      slug: 'salary',
      createdAt: new Date('2026-10-01T12:00:00Z'),
    })
    const createdAt = new Date('2026-11-01T12:00:00Z')
    await makeTransaction(user.id, org.id, {
      id: '019aa040-0000-7000-8000-000000000002',
      categoryId: salary.id,
      createdAt,
    })
    await makeTransaction(user.id, org.id, {
      id: '019aa040-0000-7000-8000-000000000001',
      categoryId: food.id,
      createdAt,
    })
    const token = await authenticate(app)
    const list = (query: object) =>
      supertest(app.server)
        .get(`/orgs/${org.slug}/categories`)
        .set('Authorization', `Bearer ${token}`)
        .query(query)

    const firstPage = await list({ perPage: 1 })
    expect(firstPage.status).toBe(200)
    expect(firstPage.body.categories).toEqual([
      expect.objectContaining({
        id: food.id,
        transactionsCount: 1,
        isLastUsed: false,
      }),
    ])
    expect(firstPage.body.meta).toEqual({
      page: 1,
      perPage: 1,
      total: 2,
      totalPages: 2,
    })

    const secondPage = await list({ page: 2, perPage: 1 })
    expect(secondPage.status).toBe(200)
    expect(secondPage.body.categories).toEqual([
      expect.objectContaining({
        id: salary.id,
        transactionsCount: 1,
        isLastUsed: true,
      }),
    ])

    const filtered = await list({ name: 'FOO' })
    expect(filtered.status).toBe(200)
    expect(filtered.body.categories).toEqual([
      expect.objectContaining({
        id: food.id,
        transactionsCount: 1,
        isLastUsed: false,
      }),
    ])
    expect(filtered.body.meta).toEqual({
      page: 1,
      perPage: 10,
      total: 1,
      totalPages: 1,
    })
  })

  it('returns each category once in descending ID order across pages with tied creation dates', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const ids = Array.from(
      { length: 6 },
      (_, index) => `019aa040-0000-7000-8000-00000000000${index + 1}`,
    )
    const createdAt = new Date('2026-11-01T12:00:00Z')
    await db.insert(schema.categories).values(
      [3, 0, 5, 2, 4, 1].map((index) => ({
        id: ids[index],
        name: `Category ${index}`,
        slug: `category-${index}`,
        color: '#ff0000',
        ownerId: user.id,
        orgId: org.id,
        createdAt: index === 5 ? new Date('2026-10-31T12:00:00Z') : createdAt,
      })),
    )
    const token = await authenticate(app)
    const expectedIds = [ids[4], ids[3], ids[2], ids[1], ids[0], ids[5]]
    const listedIds: string[] = []

    for (const page of [1, 2, 3]) {
      const response = await supertest(app.server)
        .get(`/orgs/${org.slug}/categories`)
        .set('Authorization', `Bearer ${token}`)
        .query({ page, perPage: 2 })

      expect(response.status).toBe(200)
      expect(response.body.meta).toEqual({
        page,
        perPage: 2,
        total: 6,
        totalPages: 3,
      })
      const pageIds = response.body.categories.map(
        ({ id }: { id: string }) => id,
      )
      expect(pageIds).toEqual(expectedIds.slice((page - 1) * 2, page * 2))
      listedIds.push(...pageIds)
    }

    expect(new Set(listedIds)).toEqual(new Set(ids))
  })

  it('isolates usage across organizations even when stored category links cross organizations', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const otherOrg = await makeOrganization(user.id, { slug: 'other-org' })
    const category = await makeCategory(user.id, org.id)
    const otherCategory = await makeCategory(user.id, otherOrg.id)
    await makeTransaction(user.id, org.id, {
      categoryId: category.id,
      createdAt: new Date('2026-11-01T12:00:00Z'),
    })
    await makeTransaction(user.id, org.id, {
      categoryId: otherCategory.id,
      createdAt: new Date('2026-11-02T12:00:00Z'),
    })
    await makeTransaction(user.id, otherOrg.id, {
      categoryId: category.id,
      createdAt: new Date('2026-11-03T12:00:00Z'),
    })
    const token = await authenticate(app)

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/categories`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.categories).toEqual([
      expect.objectContaining({
        id: category.id,
        transactionsCount: 1,
        incomesCount: 0,
        expensesCount: 1,
        isLastUsed: true,
      }),
    ])

    const otherResponse = await supertest(app.server)
      .get(`/orgs/${otherOrg.slug}/categories`)
      .set('Authorization', `Bearer ${token}`)

    expect(otherResponse.status).toBe(200)
    expect(otherResponse.body.categories).toEqual([
      expect.objectContaining({ id: otherCategory.id, ...emptyUsage }),
    ])
  })

  it('should not be able to get categories without authentication', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    const response = await supertest(app.server).get(
      `/orgs/${org.slug}/categories`,
    )

    expect(response.status).toBe(401)
  })
})
