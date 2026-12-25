import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestApp } from '../../helpers/app.ts'
import { authenticate } from '../../helpers/auth.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeCategory,
  makeOrganization,
  makeTransaction,
  makeUser,
} from '../../helpers/factories.ts'

const reportDate = new Date('2026-07-15T15:00:00.000Z')

describe('GET /orgs/:slug/metrics/recent-transactions', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(reportDate)
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    try {
      await app.close()
    } finally {
      vi.useRealTimers()
    }
  })

  async function setupOrganization() {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const token = await authenticate(app)

    return {
      user,
      org,
      request: (query = '') =>
        supertest(app.server)
          .get(`/orgs/${org.slug}/metrics/recent-transactions${query}`)
          .set('Authorization', `Bearer ${token}`),
    }
  }

  it('returns an empty list without transactions in the requested organization', async () => {
    const { user, request } = await setupOrganization()
    const other = await makeOrganization(user.id, { slug: 'other-org' })
    await makeTransaction(user.id, other.id)

    const response = await request()

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ transactions: [] })
  })

  it('includes entries at the current instant and excludes future entries before applying the limit', async () => {
    const { user, org, request } = await setupOrganization()
    const other = await makeOrganization(user.id, { slug: 'other-org' })
    const category = await makeCategory(user.id, org.id, {
      name: 'Supplies',
      color: '#123456',
    })
    const beforeReportDate = new Date('2026-07-15T14:59:59.999Z')
    const [older, newer, canceled] = await Promise.all([
      makeTransaction(user.id, org.id, {
        title: 'Older expense',
        amount: 501,
        type: 'expense',
        status: 'paid',
        transactionDate: beforeReportDate,
        createdAt: new Date('2026-07-09T10:00:00.000Z'),
      }),
      makeTransaction(user.id, org.id, {
        title: 'Newer income',
        amount: 1234,
        type: 'income',
        status: 'pending',
        transactionDate: beforeReportDate,
        createdAt: new Date('2026-07-09T11:00:00.000Z'),
      }),
      makeTransaction(user.id, org.id, {
        title: 'Canceled expense',
        description: 'Canceled after scheduling',
        amount: 1021,
        type: 'expense',
        status: 'canceled',
        categoryId: category.id,
        transactionDate: reportDate,
        createdAt: new Date('2026-07-08T15:00:00.000Z'),
      }),
      makeTransaction(user.id, org.id, {
        transactionDate: new Date('2026-07-15T15:00:00.001Z'),
        status: 'pending',
      }),
      makeTransaction(user.id, org.id, {
        transactionDate: new Date('2026-08-10T15:00:00.000Z'),
        status: 'paid',
      }),
      makeTransaction(user.id, other.id, {
        title: 'Foreign transaction',
        transactionDate: reportDate,
      }),
    ])

    const [response, limited] = await Promise.all([
      request(),
      request('?limit=2'),
    ])
    const expected = [
      {
        id: canceled.id,
        title: 'Canceled expense',
        description: 'Canceled after scheduling',
        amount: 10.21,
        type: 'expense',
        status: 'canceled',
        category: { id: category.id, name: 'Supplies', color: '#123456' },
        transactionDate: '2026-07-15T15:00:00.000Z',
      },
      {
        id: newer.id,
        title: 'Newer income',
        description: null,
        amount: 12.34,
        type: 'income',
        status: 'pending',
        category: null,
        transactionDate: '2026-07-15T14:59:59.999Z',
      },
      {
        id: older.id,
        title: 'Older expense',
        description: null,
        amount: 5.01,
        type: 'expense',
        status: 'paid',
        category: null,
        transactionDate: '2026-07-15T14:59:59.999Z',
      },
    ]

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ transactions: expected })
    expect(limited.status).toBe(200)
    expect(limited.body).toEqual({ transactions: expected.slice(0, 2) })
  })

  it('defaults to five and allows a limit of ten results', async () => {
    const { user, org, request } = await setupOrganization()
    const transactions = await Promise.all(
      Array.from({ length: 11 }, (_, index) =>
        makeTransaction(user.id, org.id, {
          transactionDate: new Date(Date.UTC(2026, 6, index + 1, 15)),
        }),
      ),
    )

    const [defaultLimit, upperLimit] = await Promise.all([
      request(),
      request('?limit=10'),
    ])
    const ids = transactions.map(({ id }) => id).reverse()

    expect(defaultLimit.status).toBe(200)
    expect(defaultLimit.body.transactions).toHaveLength(5)
    expect(defaultLimit.body.transactions).toMatchObject(
      ids.slice(0, 5).map((id) => ({ id })),
    )
    expect(upperLimit.status).toBe(200)
    expect(upperLimit.body.transactions).toHaveLength(10)
    expect(upperLimit.body.transactions).toMatchObject(
      ids.slice(0, 10).map((id) => ({ id })),
    )
  })

  it('keeps recent transactions with external category references in the ordered results', async () => {
    const { user, org, request } = await setupOrganization()
    const other = await makeOrganization(user.id, { slug: 'other-org' })
    const [local, foreign, anotherForeign] = await Promise.all([
      makeCategory(user.id, org.id, {
        name: 'Travel',
        slug: 'travel',
        color: '#123456',
      }),
      makeCategory(user.id, other.id, {
        name: 'External travel',
        slug: 'travel',
        color: '#654321',
      }),
      makeCategory(user.id, other.id, {
        name: 'External only',
        color: '#456789',
      }),
    ])

    const [first, second, third, fourth] = await Promise.all(
      [foreign.id, anotherForeign.id, null, local.id].map((categoryId, index) =>
        makeTransaction(user.id, org.id, {
          categoryId,
          amount: 2005 - index,
          transactionDate: new Date(reportDate.getTime() - index),
        }),
      ),
    )
    await makeTransaction(user.id, other.id, {
      categoryId: foreign.id,
      transactionDate: reportDate,
    })
    await makeTransaction(user.id, org.id, {
      categoryId: anotherForeign.id,
      transactionDate: new Date(reportDate.getTime() + 1),
    })

    const [response, limited] = await Promise.all([
      request(),
      request('?limit=2'),
    ])
    const expected = [
      { id: first.id, category: null, amount: 20.05 },
      { id: second.id, category: null, amount: 20.04 },
      { id: third.id, category: null, amount: 20.03 },
      {
        id: fourth.id,
        category: { id: local.id, name: local.name, color: local.color },
        amount: 20.02,
      },
    ]

    expect(response.status).toBe(200)
    expect(response.body.transactions).toMatchObject(expected)
    expect(limited.status).toBe(200)
    expect(limited.body.transactions).toMatchObject(expected.slice(0, 2))
  })

  it.each(['0', '11'])('rejects limit=%s', async (limit) => {
    const { request } = await setupOrganization()
    const response = await request(`?limit=${limit}`)

    expect(response.status).toBe(400)
    expect(response.body).toMatchObject({ message: 'Validation error' })
  })
})
