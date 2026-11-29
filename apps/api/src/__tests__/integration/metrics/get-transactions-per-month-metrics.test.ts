import dayjs from 'dayjs'
import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { createTestApp } from '../../helpers/app.ts'
import { authenticate } from '../../helpers/auth.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import { makeOrganization, makeUser } from '../../helpers/factories.ts'

const reportDate = new Date('2026-02-20T15:00:00.000Z')

describe('GET /orgs/:slug/metrics/transactions-per-month', () => {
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

  it('should be able to get transactions per month', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    await db.insert(schema.transactions).values([
      {
        title: 'Salary',
        type: 'INCOME',
        amount: 500000,
        status: 'PAID',
        transactionDate: new Date(),
        ownerId: user.id,
        orgId: org.id,
      },
      {
        title: 'Rent',
        type: 'EXPENSE',
        amount: 200000,
        status: 'PAID',
        transactionDate: new Date(),
        ownerId: user.id,
        orgId: org.id,
      },
    ])

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/metrics/transactions-per-month`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.transactions).toHaveLength(12)
    expect(response.body.transactions[0]).toMatchObject({
      incomes: 0,
      expenses: 0,
    })
    expect(response.body.transactions[11]).toMatchObject({
      incomes: 5000,
      expenses: 2000,
    })
  })

  it('should be able to filter by last months', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    await db.insert(schema.transactions).values([
      {
        title: 'Salary',
        type: 'INCOME',
        amount: 500000,
        status: 'PAID',
        transactionDate: new Date(),
        ownerId: user.id,
        orgId: org.id,
      },
      {
        title: 'Old salary',
        type: 'INCOME',
        amount: 500000,
        status: 'PAID',
        transactionDate: dayjs().subtract(2, 'months').toDate(),
        ownerId: user.id,
        orgId: org.id,
      },
    ])

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/metrics/transactions-per-month?months=1`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.transactions).toHaveLength(1)
    expect(response.body.transactions[0].incomes).toBe(5000)
  })

  it('should ignore canceled transactions', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    await db.insert(schema.transactions).values([
      {
        title: 'Salary',
        type: 'INCOME',
        amount: 500000,
        status: 'PAID',
        transactionDate: new Date(),
        ownerId: user.id,
        orgId: org.id,
      },
      {
        title: 'Canceled',
        type: 'INCOME',
        amount: 100000,
        status: 'CANCELED',
        transactionDate: new Date(),
        ownerId: user.id,
        orgId: org.id,
      },
    ])

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/metrics/transactions-per-month`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.transactions[11].incomes).toBe(5000)
  })

  it('keeps expenses separate from income in the last six months', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    const now = dayjs()

    await db.insert(schema.transactions).values([
      {
        title: 'Recent Expense',
        type: 'EXPENSE',
        amount: 150000,
        status: 'PAID',
        transactionDate: now.toDate(),
        ownerId: user.id,
        orgId: org.id,
      },
      {
        title: 'Old Expense',
        type: 'EXPENSE',
        amount: 50000,
        status: 'PAID',
        transactionDate: now.subtract(2, 'month').toDate(),
        ownerId: user.id,
        orgId: org.id,
      },
      {
        title: 'Income Ignored',
        type: 'INCOME',
        amount: 200000,
        status: 'PAID',
        transactionDate: now.toDate(),
        ownerId: user.id,
        orgId: org.id,
      },
    ])

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/metrics/transactions-per-month?months=6`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.transactions).toHaveLength(6)

    // current month should include Recent Expense (150000 -> 1500.00)
    const currentMonth = response.body.transactions[5]
    expect(currentMonth).toHaveProperty('date')
    expect(currentMonth.expenses).toBe(1500)
    expect(response.body.transactions[3].expenses).toBe(500)
  })

  it('should not be able to get transactions per month without authentication', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    const response = await supertest(app.server).get(
      `/orgs/${org.slug}/metrics/transactions-per-month`,
    )

    expect(response.status).toBe(401)
  })
})
