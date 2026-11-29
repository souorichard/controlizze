import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { createTestApp } from '../../helpers/app.ts'
import { authenticate } from '../../helpers/auth.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeCategory,
  makeOrganization,
  makeUser,
} from '../../helpers/factories.ts'

const reportDate = new Date('2026-07-15T15:00:00.000Z')

describe('GET /orgs/:slug/metrics/top-expense-categories', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(reportDate)
  })

  afterEach(async () => {
    vi.useRealTimers()
    await app.close()
  })

  it('should be able to get top expense categories', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    const food = await makeCategory(user.id, org.id, {
      name: 'Food',
    })
    const rent = await makeCategory(user.id, org.id, {
      name: 'Rent',
    })

    await db.insert(schema.transactions).values([
      {
        title: 'Supermarket',
        type: 'EXPENSE',
        amount: 30000,
        status: 'PAID',
        transactionDate: new Date(),
        categoryId: food.id,
        ownerId: user.id,
        orgId: org.id,
      },
      {
        title: 'Rent',
        type: 'EXPENSE',
        amount: 150000,
        status: 'PAID',
        transactionDate: new Date(),
        categoryId: rent.id,
        ownerId: user.id,
        orgId: org.id,
      },
    ])

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/metrics/top-expense-categories`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.totalAmount).toBe(1800)
    expect(response.body.categories).toHaveLength(2)
    expect(response.body.categories[0].category).toBe('Rent')
    expect(response.body.categories[0].amount).toBe(1500)
    expect(response.body.categories[0].percentage).toBeCloseTo(83.3333)
    expect(response.body.categories[1].category).toBe('Food')
    expect(response.body.categories[1].amount).toBe(300)
    expect(response.body.categories[1].percentage).toBeCloseTo(16.6667)
  })

  it('should group expenses outside the top five and use the current month total', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const currentMonth = new Date('2026-07-01T03:00:00.000Z')
    const nextMonth = new Date('2026-08-01T03:00:00.000Z')
    const expenses = [
      { name: 'Rent', color: '#112233', amount: 901 },
      { name: 'Food', color: '#223344', amount: 802 },
      { name: 'Utilities', color: '#334455', amount: 703 },
      { name: 'Transport', color: '#445566', amount: 604 },
      { name: 'Health', color: '#556677', amount: 505 },
      { name: 'Leisure', color: '#667788', amount: 406 },
      {
        name: 'Education',
        color: '#778899',
        amount: 307,
        transactionDate: new Date(nextMonth.getTime() - 1),
      },
      {
        name: 'Previous month',
        color: '#8899aa',
        amount: 1000,
        transactionDate: new Date(currentMonth.getTime() - 1),
      },
      {
        name: 'Next month',
        color: '#99aabb',
        amount: 1000,
        transactionDate: nextMonth,
      },
    ]

    const transactions = await Promise.all(
      expenses.map(async ({ name, color, amount, transactionDate }) => {
        const category = await makeCategory(user.id, org.id, { name, color })

        return {
          title: name,
          type: 'EXPENSE' as const,
          amount,
          status: 'PAID' as const,
          transactionDate: transactionDate ?? currentMonth,
          categoryId: category.id,
          ownerId: user.id,
          orgId: org.id,
        }
      }),
    )

    await db.insert(schema.transactions).values(transactions)

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/metrics/top-expense-categories`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.totalAmount).toBe(42.28)
    expect(response.body.categories).toEqual([
      ...expenses.slice(0, 5).map(({ name, color, amount }) => ({
        category: name,
        color,
        amount: amount / 100,
        percentage: expect.closeTo((amount / 4228) * 100),
      })),
      {
        category: 'Others',
        color: '#6b7280',
        amount: 7.13,
        percentage: expect.closeTo((713 / 4228) * 100),
      },
    ])
  })

  it.each([
    { adjustment: -2000, totalAmount: 80, percentages: [100, 0] },
    { adjustment: -10000, totalAmount: 0, percentages: [0, 0] },
  ])('should keep percentages in range when adjustments leave a net total of $totalAmount', async ({
    adjustment,
    totalAmount,
    percentages,
  }) => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const food = await makeCategory(user.id, org.id)
    const transport = await makeCategory(user.id, org.id, {
      name: 'Transport',
    })

    await db.insert(schema.transactions).values([
      {
        title: 'Supermarket',
        amount: 10000,
        transactionDate: reportDate,
        categoryId: food.id,
        ownerId: user.id,
        orgId: org.id,
      },
      {
        title: 'Adjustment',
        amount: adjustment,
        transactionDate: reportDate,
        categoryId: transport.id,
        ownerId: user.id,
        orgId: org.id,
      },
    ])

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/metrics/top-expense-categories`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.totalAmount).toBe(totalAmount)
    expect(response.body.categories).toEqual([
      {
        category: food.name,
        color: food.color,
        amount: 100,
        percentage: percentages[0],
      },
      {
        category: transport.name,
        color: transport.color,
        amount: adjustment / 100,
        percentage: percentages[1],
      },
    ])
  })

  it('should ignore canceled transactions', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    const food = await makeCategory(user.id, org.id, {
      name: 'Food',
    })

    await db.insert(schema.transactions).values([
      {
        title: 'Supermarket',
        type: 'EXPENSE',
        amount: 30000,
        status: 'PAID',
        transactionDate: new Date(),
        categoryId: food.id,
        ownerId: user.id,
        orgId: org.id,
      },
      {
        title: 'Canceled',
        type: 'EXPENSE',
        amount: 100000,
        status: 'CANCELED',
        transactionDate: new Date(),
        categoryId: food.id,
        ownerId: user.id,
        orgId: org.id,
      },
    ])

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/metrics/top-expense-categories`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.categories[0].amount).toBe(300)
  })

  it('should not include income transactions', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    await db.insert(schema.transactions).values({
      title: 'Salary',
      type: 'INCOME',
      amount: 500000,
      status: 'PAID',
      transactionDate: new Date(),
      ownerId: user.id,
      orgId: org.id,
    })

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/metrics/top-expense-categories`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ totalAmount: 0, categories: [] })
  })

  it('should not be able to get top expense categories without authentication', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    const response = await supertest(app.server).get(
      `/orgs/${org.slug}/metrics/top-expense-categories`,
    )

    expect(response.status).toBe(401)
  })
})
