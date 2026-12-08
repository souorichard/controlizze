import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestApp } from '../../helpers/app.ts'
import { authenticate } from '../../helpers/auth.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeCategory,
  makeOrganization,
  makeRecurrence,
  makeUser,
} from '../../helpers/factories.ts'

describe('GET /orgs/:slug/recurrences', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    vi.useRealTimers()
    await app.close()
  })

  it('should be able to get recurrences', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id)

    await makeRecurrence(user.id, org.id, category.id, {
      title: 'Salary',
    })
    await makeRecurrence(user.id, org.id, category.id, {
      title: 'Bonus',
    })

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/recurrences`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.recurrences).toHaveLength(2)
    expect(response.body.meta).toMatchObject({
      page: 1,
      perPage: 10,
      total: 2,
      totalPages: 1,
    })
  })

  it('should be able to filter by title', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id)

    await makeRecurrence(user.id, org.id, category.id, {
      title: 'Salary',
    })
    await makeRecurrence(user.id, org.id, category.id, {
      title: 'Rent',
    })

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/recurrences?title=sal`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.recurrences).toHaveLength(1)
    expect(response.body.recurrences[0].title).toBe('Salary')
  })

  it('should be able to filter by type', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const incomeCategory = await makeCategory(user.id, org.id, {})
    const expenseCategory = await makeCategory(user.id, org.id, {
      name: 'Rent',
    })

    await makeRecurrence(user.id, org.id, incomeCategory.id, {
      title: 'Salary',
      type: 'income',
    })
    await makeRecurrence(user.id, org.id, expenseCategory.id, {
      title: 'Rent',
      type: 'expense',
    })

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/recurrences?type=income`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.recurrences).toHaveLength(1)
    expect(response.body.recurrences[0].title).toBe('Salary')
  })

  it('should be able to filter by status', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id)

    await makeRecurrence(user.id, org.id, category.id, {
      title: 'Salary',
      status: 'active',
    })
    await makeRecurrence(user.id, org.id, category.id, {
      title: 'Bonus',
      status: 'paused',
    })

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/recurrences?status=active`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.recurrences).toHaveLength(1)
    expect(response.body.recurrences[0].title).toBe('Salary')
  })

  it('should be able to filter by frequency', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id)

    await makeRecurrence(user.id, org.id, category.id, {
      title: 'Salary',
      frequency: 'monthly',
    })
    await makeRecurrence(user.id, org.id, category.id, {
      title: 'Bonus',
      frequency: 'yearly',
    })

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/recurrences?frequency=monthly`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.recurrences).toHaveLength(1)
    expect(response.body.recurrences[0].title).toBe('Salary')
  })

  it('exposes cursor dates and an inclusive end while overdue work remains', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-07-16T15:00:00.000Z'))

    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id)
    const startDate = new Date('2026-06-15T15:00:00.000Z')
    const endDate = new Date('2026-07-15T15:00:00.000Z')
    const due = await makeRecurrence(user.id, org.id, category.id, {
      startDate,
      endDate,
      nextExecutionDate: endDate,
      lastGeneratedAt: startDate,
    })
    const next = new Date('2026-08-15T15:00:00.000Z')
    const ended = await makeRecurrence(user.id, org.id, category.id, {
      startDate,
      endDate,
      nextExecutionDate: next,
      lastGeneratedAt: endDate,
    })
    const token = await authenticate(app)

    const response = await app.inject({
      url: `/orgs/${org.slug}/recurrences`,
      headers: { authorization: `Bearer ${token}` },
    })

    expect(response.statusCode).toBe(200)
    expect(response.json().recurrences).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: due.id,
          status: 'active',
          nextExecutionDate: endDate.toISOString(),
          lastGeneratedAt: startDate.toISOString(),
          isScheduleEnded: false,
        }),
        expect.objectContaining({
          id: ended.id,
          status: 'active',
          nextExecutionDate: next.toISOString(),
          lastGeneratedAt: endDate.toISOString(),
          isScheduleEnded: true,
        }),
      ]),
    )
  })

  it('filters by category ID and paginates ties with the same filtered total', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id, {
      name: 'Café',
      slug: 'cafe',
    })
    const sameSlug = await makeCategory(user.id, org.id, {
      name: 'Cafe',
      slug: 'cafe',
    })
    const createdAt = new Date('2026-07-15T15:00:00.000Z')
    const earlierId = '019baab0-c800-7000-8000-000000000001'
    const laterId = '019baab0-c800-7000-8000-000000000002'
    await makeRecurrence(user.id, org.id, category.id, {
      createdAt,
      id: earlierId,
    })
    await makeRecurrence(user.id, org.id, category.id, {
      createdAt,
      id: laterId,
    })
    await makeRecurrence(user.id, org.id, sameSlug.id, { createdAt })
    await makeRecurrence(user.id, org.id, category.id, {
      createdAt,
      status: 'paused',
    })
    const uncategorized = await makeRecurrence(user.id, org.id, category.id, {
      categoryId: null,
    })
    const anotherOrg = await makeOrganization(user.id, { slug: 'other-org' })
    const otherCategory = await makeCategory(user.id, anotherOrg.id, {
      slug: 'cafe',
    })
    await makeRecurrence(user.id, anotherOrg.id, otherCategory.id, {
      createdAt,
    })
    const token = await authenticate(app)
    const request = (query: string) =>
      app.inject({
        url: `/orgs/${org.slug}/recurrences${query}`,
        headers: { authorization: `Bearer ${token}` },
      })

    for (const [page, id] of [
      [1, laterId],
      [2, earlierId],
    ] as const) {
      const response = await request(
        `?categoryId=${category.id}&status=active&page=${page}&perPage=1`,
      )
      expect(response.statusCode).toBe(200)
      expect(response.json()).toMatchObject({
        recurrences: [{ id }],
        meta: { page, perPage: 1, total: 2, totalPages: 2 },
      })
    }

    for (const missingId of [
      otherCategory.id,
      '019baab0-c800-7000-8000-000000000099',
    ]) {
      const response = await request(`?categoryId=${missingId}`)
      expect(response.statusCode).toBe(200)
      expect(response.json()).toMatchObject({
        recurrences: [],
        meta: { total: 0, totalPages: 0 },
      })
    }

    const unfiltered = await request('')
    expect(unfiltered.statusCode).toBe(200)
    expect(unfiltered.json().recurrences).toContainEqual(
      expect.objectContaining({ id: uncategorized.id, category: null }),
    )

    const invalid = await request('?categoryId=not-a-uuid')
    expect(invalid.statusCode).toBe(400)
    expect(invalid.json().errors).toMatchObject([{ path: ['categoryId'] }])
  })

  it('should not be able to get recurrences without authentication', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    const response = await supertest(app.server).get(
      `/orgs/${org.slug}/recurrences`,
    )

    expect(response.status).toBe(401)
  })
})
